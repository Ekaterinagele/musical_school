import { PartialType } from '@nestjs/swagger';
import { CreateInstrumentDto } from './create-instrument.dto.js';

export class UpdateInstrumentDto extends PartialType(CreateInstrumentDto) {}