import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { RentalController } from './rental.controller.js';
import { RentalService } from './rental.service.js';
import { Rental } from './rental.model.js';
import { Student } from '../student/student.model.js';
import { Instrument } from '../instrument/instrument.model.js';

@Module({
  imports: [SequelizeModule.forFeature([Rental, Student, Instrument])],
  controllers: [RentalController],
  providers: [RentalService],
})
export class RentalModule {}