import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { InstrumentService } from './instrument.service.js';
import { CreateInstrumentDto } from './dto/create-instrument.dto.js';
import { UpdateInstrumentDto } from './dto/update-instrument.dto.js';
import { QueryInstrumentDto } from './dto/query-instrument.dto.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';

@ApiTags('Инструменты')
@Controller('instruments')
export class InstrumentController {
  constructor(private readonly instrumentService: InstrumentService) {}

  @ApiOperation({ summary: 'Список инструментов (все)' })
  @Get()
  findAll(@Query() query: QueryInstrumentDto) {
    return this.instrumentService.findAll(query);
  }

  @ApiOperation({ summary: 'Инструмент по id (все)' })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.instrumentService.findOne(id);
  }

  @ApiOperation({ summary: 'Добавление (Админ)' })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Post()
  create(@Body() dto: CreateInstrumentDto) {
    return this.instrumentService.create(dto);
  }

  @ApiOperation({ summary: 'Изменение (Админ)' })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateInstrumentDto) {
    return this.instrumentService.update(id, dto);
  }

  @ApiOperation({ summary: 'Удаление (Админ)' })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.instrumentService.remove(id);
  }
}