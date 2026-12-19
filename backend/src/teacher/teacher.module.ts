import { Module } from '@nestjs/common';
import { TeacherController } from './teacher.controller.js';
import { TeacherService } from './teacher.service.js';
import { SequelizeModule } from '@nestjs/sequelize';
import { Teacher } from './teacher.model.js';

@Module({
  imports: [SequelizeModule.forFeature([Teacher])],
  controllers: [TeacherController],
  providers: [TeacherService]
})
export class TeacherModule {}
