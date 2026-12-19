import { Module } from '@nestjs/common';
import { StudentController } from './student.controller.js';
import { SequelizeModule } from '@nestjs/sequelize';
import { StudentService } from './student.service.js';
import { Student } from './student.model.js'

@Module({
  imports: [SequelizeModule.forFeature([Student])],
  controllers: [StudentController],
  providers: [StudentService]
})
export class StudentModule {}
