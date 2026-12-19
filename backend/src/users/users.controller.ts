import { Controller, Get, Patch, Delete, Param, Body, UseGuards, ParseIntPipe, BadRequestException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { UpdatePasswordDto } from './dto/update-password.dto.js';

@ApiTags('Пользователи')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(Role.Admin)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: 'Список всех пользователей (Админ)' })
  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @ApiOperation({ summary: 'Изменение роли пользователя (Админ)' })
  @Patch(':id/role')
  async updateRole(
    @Param('id', ParseIntPipe) id: number,
    @Body('role') role: Role,
    @CurrentUser() user: JwtPayload,
  ) {
    if (id === user.sub) {
      throw new BadRequestException('Вы не можете изменить роль самому себе');
    }
    return this.usersService.updateRole(id, role);
  }

  @ApiOperation({ summary: 'Удаление пользователя (Админ)' })
  @Delete(':id')
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ) {
    if (id === user.sub) {
      throw new BadRequestException('Вы не можете удалить самого себя');
    }
    return this.usersService.remove(id);
  }
  @ApiOperation({ summary: 'Изменение пароля пользователя (Админ)' })
  @Patch(':id/password')
  updatePassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePasswordDto,
  ) {
    return this.usersService.updatePassword(id, dto.password);
  }
}