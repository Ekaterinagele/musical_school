import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { User } from './users.model.js';
import { Role } from '../common/enums/role.enum.js';
import { Teacher } from '../teacher/teacher.model.js';
import { Student } from '../student/student.model.js';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User)
    private readonly userModel: typeof User,
  ) {}

  async findById(id: number): Promise<User> {
    const user = await this.userModel.findByPk(id);
    if (!user) {
      throw new NotFoundException(`Пользователь с id=${id} не найден`);
    }
    return user;
  }

  findByUsernameWithPassword(username: string): Promise<User | null> {
    return this.userModel.unscoped().findOne({ where: { username } });
  }

  async exists(username: string): Promise<boolean> {
    const count = await this.userModel.count({ where: { username } });
    return count > 0;
  }

  create(data: Partial<User>): Promise<User> {
    return this.userModel.create({ ...data });
  }

  findAll(): Promise<User[]> {
    return this.userModel.findAll();
  }

  async updateRole(id: number, role: Role): Promise<User> {
    const user = await this.findById(id);
    await user.update({ role });

    if (role === Role.Teacher) {
      const exists = await Teacher.findOne({ where: { user_id: id } });
      if (!exists) {
        await Teacher.create({ user_id: id, subject: 'Не указан', years: 0 });
      }
    }

    if (role === Role.Student) {
      const exists = await Student.findOne({ where: { user_id: id } });
      if (!exists) {
        await Student.create({ user_id: id });
      }
    }

    return user;
  }

  async remove(id: number): Promise<{ message: string }> {
    const user = await this.findById(id);
    await user.destroy();
    return { message: `Пользователь с id=${id} удален` };
  }
  async updatePassword(id: number, password: string): Promise<{ message: string }> {
    const user = await this.findById(id);
    const passwordHash = await bcrypt.hash(password, 10);
    await user.update({ password: passwordHash });
    return { message: 'Пароль пользователя обновлён' };
  }
}