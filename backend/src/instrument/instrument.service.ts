import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Instrument } from './instrument.model.js';
import { CreateInstrumentDto } from './dto/create-instrument.dto.js';
import { UpdateInstrumentDto } from './dto/update-instrument.dto.js';
import { QueryInstrumentDto } from './dto/query-instrument.dto.js';

@Injectable()
export class InstrumentService {
  constructor(
    @InjectModel(Instrument)
    private readonly instrumentModel: typeof Instrument,
  ) {}

  async findAll(query: QueryInstrumentDto) {
    const { search, status, page = 1, limit = 10 } = query;
    const where: any = {};

    if (search) {
      where.name = { [Op.iLike]: `%${search}%` };
    }
    if (status) {
      where.status = status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
    }

    const { rows, count } = await this.instrumentModel.findAndCountAll({
      where,
      limit,
      offset: (page - 1) * limit,
      order: [['id', 'ASC']],
    });

    return {
      items: rows,
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit),
    };
  }

  async findOne(id: number): Promise<Instrument> {
    const instrument = await this.instrumentModel.findByPk(id);
    if (!instrument) {
      throw new NotFoundException(`Инструмент с id=${id} не найден`);
    }
    return instrument;
  }

  create(dto: CreateInstrumentDto): Promise<Instrument> {
    return this.instrumentModel.create(Object.fromEntries(Object.entries(dto)));
  }

  async update(id: number, dto: UpdateInstrumentDto): Promise<Instrument> {
    const instrument = await this.findOne(id);
    return instrument.update(Object.assign({}, dto));
  }

  async remove(id: number): Promise<{ message: string }> {
    const instrument = await this.findOne(id);
    await instrument.destroy();
    return { message: `Инструмент с id=${id} удален` };
  }
}