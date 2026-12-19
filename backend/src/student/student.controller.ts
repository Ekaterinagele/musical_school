import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { Student } from './student.model.js';
import { User } from '../users/users.model.js';

@ApiTags('Ученики')
@Controller('student')
export class StudentController {
  @ApiOperation({ summary: 'Список учеников (авторизованные)' })
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  @Get()
  findAll() {
    return Student.findAll({
      include: [{ model: User, attributes: ['id', 'firstname', 'lastname', 'middlename'] }],
      order: [['id', 'ASC']],
    });
  }
}