import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { InstrumentController } from './instrument.controller.js';
import { InstrumentService } from './instrument.service.js';
import { Instrument } from './instrument.model.js';

@Module({
  imports: [SequelizeModule.forFeature([Instrument])],
  controllers: [InstrumentController],
  providers: [InstrumentService],
})
export class InstrumentModule {}