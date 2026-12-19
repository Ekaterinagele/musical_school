import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Lesson } from './lesson.model.js';
import { CreateLessonDto } from './dto/create-lesson.dto.js';
import { UpdateLessonDto } from './dto/update-lesson.dto.js';
import { Teacher } from '../teacher/teacher.model.js';
import { Student } from '../student/student.model.js';
import { Instrument } from '../instrument/instrument.model.js';
import { User } from '../users/users.model.js';

const LESSON_INCLUDE = [
  {
    model: Teacher,
    include: [{ model: User, attributes: ['id', 'firstname', 'lastname', 'middlename'] }],
  },
  {
    model: Student,
    include: [{ model: User, attributes: ['id', 'firstname', 'lastname', 'middlename'] }],
  },
  Instrument,
];

@Injectable()
export class LessonService {
  constructor(
    @InjectModel(Lesson)
    private readonly lessonModel: typeof Lesson,
  ) {}

  findAll(): Promise<Lesson[]> {
    return this.lessonModel.findAll({
      include: LESSON_INCLUDE,
      order: [['time', 'ASC']],
    });
  }

  async findOne(id: number): Promise<Lesson> {
    const lesson = await this.lessonModel.findByPk(id, {
      include: LESSON_INCLUDE,
    });
    if (!lesson) {
      throw new NotFoundException(`Занятие с id=${id} не найдено`);
    }
    return lesson;
  }

  private async checkTimeConflicts(params: {
    teacher_id: number;
    student_id: number;
    instrument_id?: number | null;
    time: Date | string;
    duration: number;
    excludeId?: number;
  }) {
    const newStart = new Date(params.time).getTime();
    if (Number.isNaN(newStart)) return;
    const newEnd = newStart + (params.duration || 60) * 60_000;

    const orConditions: any[] = [
      { teacher_id: params.teacher_id },
      { student_id: params.student_id },
    ];
    if (params.instrument_id) {
      orConditions.push({ instrument_id: params.instrument_id });
    }

    const where: any = { [Op.or]: orConditions };
    if (params.excludeId !== undefined) {
      where.id = { [Op.ne]: params.excludeId };
    }

    const candidates = await this.lessonModel.findAll({ where });

    for (const item of candidates) {
      const itemStart = new Date(item.time).getTime();
      const itemEnd = itemStart + (item.duration || 60) * 60_000;

      if (newStart < itemEnd && itemStart < newEnd) {
        if (item.teacher_id === params.teacher_id) {
          throw new ConflictException('У преподавателя уже есть занятие в это время');
        }
        if (item.student_id === params.student_id) {
          throw new ConflictException('У ученика уже есть занятие в это время');
        }
        if (params.instrument_id && item.instrument_id === params.instrument_id) {
          throw new ConflictException('Этот инструмент уже занят на другом занятии в это время');
        }
      }
    }
  }

  async create(dto: CreateLessonDto): Promise<Lesson> {
    await this.checkTimeConflicts({
      teacher_id: dto.teacher_id,
      student_id: dto.student_id,
      instrument_id: dto.instrument_id,
      time: dto.time,
      duration: dto.duration ?? 60,
    });
    return this.lessonModel.create(Object.fromEntries(Object.entries(dto)));
  }

  async update(id: number, dto: UpdateLessonDto): Promise<Lesson> {
    const lesson = await this.findOne(id);
    await this.checkTimeConflicts({
      teacher_id: dto.teacher_id ?? lesson.teacher_id,
      student_id: dto.student_id ?? lesson.student_id,
      instrument_id: dto.instrument_id !== undefined ? dto.instrument_id : lesson.instrument_id,
      time: dto.time ?? lesson.time,
      duration: dto.duration ?? lesson.duration,
      excludeId: id,
    });
    return lesson.update(Object.assign({}, dto));
  }

  async remove(id: number): Promise<{ message: string }> {
    const lesson = await this.findOne(id);
    await lesson.destroy();
    return { message: `Занятие с id=${id} удалено` };
  }
}