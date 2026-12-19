import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RentalService } from './rental.service.js';
import { CreateRentalDto } from './dto/create-rental.dto.js';
import { UpdateRentalDto } from './dto/update-rental.dto.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';

@ApiTags('Аренда')
@Controller('rentals')
export class RentalController {
  constructor(private readonly rentalService: RentalService) {}

  @ApiOperation({ summary: 'Список аренды (авторизованные)' })
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  @Get()
  findAll(@Req() req: { user?: { id?: number; sub?: number; role?: string } }) {
    const userId = Number(req.user?.id ?? req.user?.sub);
    return this.rentalService.findAll({
      id: Number.isNaN(userId) ? undefined : userId,
      role: req.user?.role,
    });
  }

  @ApiOperation({ summary: 'Аренда по id (авторизованные)' })
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: { user?: { id?: number; sub?: number; role?: string } },
  ) {
    const userId = Number(req.user?.id ?? req.user?.sub);
    return this.rentalService.findOne(id, {
      id: Number.isNaN(userId) ? undefined : userId,
      role: req.user?.role,
    });
  }

  @ApiOperation({ summary: 'Оформление аренды (Админ, Ученик)' })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.Student)
  @Post()
  create(
    @Body() dto: CreateRentalDto,
    @Req() req: { user?: { id?: number; sub?: number; role?: string } },
  ) {
    const userId = Number(req.user?.id ?? req.user?.sub);
    return this.rentalService.create(dto, {
      id: Number.isNaN(userId) ? undefined : userId,
      role: req.user?.role,
    });
  }

  @ApiOperation({ summary: 'Изменение аренды (Админ)' })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRentalDto) {
    return this.rentalService.update(id, dto);
  }

  @ApiOperation({ summary: 'Удаление записи аренды (Админ)' })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.Admin)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.rentalService.remove(id);
  }
}