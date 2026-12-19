import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { LessonController } from './lesson.controller.js';
import { LessonService } from './lesson.service.js';
import { Lesson } from './lesson.model.js';
import { Teacher } from '../teacher/teacher.model.js';
import { Student } from '../student/student.model.js';
import { Instrument } from '../instrument/instrument.model.js';

@Module({
  imports: [SequelizeModule.forFeature([Lesson, Teacher, Student, Instrument])],
  controllers: [LessonController],
  providers: [LessonService],
})
export class LessonModule {}