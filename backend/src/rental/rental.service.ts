import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Rental } from './rental.model.js';
import { CreateRentalDto } from './dto/create-rental.dto.js';
import { UpdateRentalDto } from './dto/update-rental.dto.js';
import { Student } from '../student/student.model.js';
import { Instrument } from '../instrument/instrument.model.js';
import { User } from '../users/users.model.js';
import { Teacher } from '../teacher/teacher.model.js';
import { Lesson } from '../lesson/lesson.model.js';
import { Role } from '../common/enums/role.enum.js';

const RENTAL_INCLUDE = [
  {
    model: Student,
    include: [{ model: User, attributes: ['id', 'firstname', 'lastname', 'middlename'] }],
  },
  Instrument,
];

@Injectable()
export class RentalService {
  constructor(@InjectModel(Rental) private readonly rentalModel: typeof Rental) {}

  async findAll(currentUser?: { id?: number; role?: string }): Promise<Rental[]> {
    if (currentUser?.role === Role.Student) {
      if (!currentUser.id) return [];
      const student = await Student.findOne({ where: { user_id: currentUser.id } });
      if (!student) return [];
      return this.rentalModel.findAll({
        where: { student_id: student.id },
        include: RENTAL_INCLUDE,
        order: [['id', 'DESC']],
      });
    }

    if (currentUser?.role === Role.Teacher) {
      if (!currentUser.id) return [];
      const teacher = await Teacher.findOne({ where: { user_id: currentUser.id } });
      if (!teacher) return [];
      const lessons = await Lesson.findAll({
        where: { teacher_id: teacher.id },
        attributes: ['student_id'],
      });
      const studentIds = [...new Set(lessons.map((l) => l.student_id))];
      if (studentIds.length === 0) return [];
      return this.rentalModel.findAll({
        where: { student_id: { [Op.in]: studentIds } },
        include: RENTAL_INCLUDE,
        order: [['id', 'DESC']],
      });
    }

    return this.rentalModel.findAll({
      include: RENTAL_INCLUDE,
      order: [['id', 'DESC']],
    });
  }

  async findOne(
    id: number,
    currentUser?: { id?: number; role?: string },
  ): Promise<Rental> {
    const rental = await this.rentalModel.findByPk(id, { include: RENTAL_INCLUDE });
    if (!rental) {
      throw new NotFoundException(`Аренда с id=${id} не найдена`);
    }

    if (currentUser?.role === Role.Student) {
      if (rental.student?.user_id !== currentUser.id) {
        throw new ForbiddenException('Можно просматривать только свои аренды');
      }
    } else if (currentUser?.role === Role.Teacher) {
      const teacher = currentUser.id
        ? await Teacher.findOne({ where: { user_id: currentUser.id } })
        : null;
      const hasLesson = teacher
        ? await Lesson.findOne({
            where: { teacher_id: teacher.id, student_id: rental.student_id },
          })
        : null;
      if (!hasLesson) {
        throw new ForbiddenException('Можно просматривать только аренды своих учеников');
      }
    }

    return rental;
  }

  async create(
    dto: CreateRentalDto,
    currentUser?: { id?: number; role?: string },
  ): Promise<Rental> {
    let studentId = dto.student_id;

    if (currentUser?.role === Role.Student) {
      if (!currentUser.id) {
        throw new NotFoundException('Не удалось определить пользователя');
      }
      let ownStudent = await Student.findOne({ where: { user_id: currentUser.id } });
      if (!ownStudent) {
        ownStudent = await Student.create({ user_id: currentUser.id });
      }
      studentId = ownStudent.id;
    } else {
      const student = await Student.findByPk(studentId);
      if (!student) {
        throw new NotFoundException(`Ученик с id=${studentId} не найден`);
      }
    }

    const studentActiveRental = await this.rentalModel.findOne({
      where: { student_id: studentId, returned: null },
    });
    if (studentActiveRental) {
      throw new ConflictException(
        'У ученика уже есть активная аренда. Нельзя арендовать более одного инструмента одновременно.',
      );
    }

    const instrument = await Instrument.findByPk(dto.instrument_id);
    if (!instrument) {
      throw new NotFoundException(`Инструмент с id=${dto.instrument_id} не найден`);
    }

    if (instrument.status !== 'В наличии') {
      throw new ConflictException(`Инструмент недоступен (статус: ${instrument.status})`);
    }

    const activeRental = await this.rentalModel.findOne({
      where: { instrument_id: dto.instrument_id, returned: null },
    });
    if (activeRental) {
      throw new ConflictException('Этот инструмент уже находится в аренде и ещё не возвращён');
    }

    const payload = Object.assign(Object.fromEntries(Object.entries(dto)), {
      student_id: studentId,
    });
    const created = await this.rentalModel.create(payload);

    if (!dto.returned) {
      await instrument.update({ status: 'В аренде' });
    }

    return created;
  }

  async update(id: number, dto: UpdateRentalDto): Promise<Rental> {
    const rental = await this.findOne(id);
    const wasReturned = Boolean(rental.returned);
    const updated = await rental.update(Object.fromEntries(Object.entries(dto)));

    if (!wasReturned && updated.returned) {
      await Instrument.update(
        { status: 'В наличии' },
        { where: { id: rental.instrument_id } },
      );
    }

    return updated;
  }

  async remove(id: number): Promise<{ message: string }> {
    const rental = await this.findOne(id);
    const wasActive = !rental.returned;
    const instrumentId = rental.instrument_id;
    await rental.destroy();

    if (wasActive) {
      await Instrument.update({ status: 'В наличии' }, { where: { id: instrumentId } });
    }

    return { message: `Аренда с id=${id} удалена` };
  }
}