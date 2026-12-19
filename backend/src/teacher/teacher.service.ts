import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Teacher } from './teacher.model.js';
import { CreateTeacherDto } from './dto/create-teacher.dto.js';
import { User } from '../users/users.model.js';

@Injectable()
export class TeacherService {
  constructor(@InjectModel(Teacher) private readonly teacherModel: typeof Teacher) {}

  findAll(): Promise<Teacher[]> {
    return this.teacherModel.findAll({
      include: [{ model: User, attributes: ['id', 'firstname', 'lastname', 'middlename'] }],
    });
  }

  create(dto: CreateTeacherDto): Promise<Teacher> {
    return this.teacherModel.create(Object.fromEntries(Object.entries(dto)));
  }
}