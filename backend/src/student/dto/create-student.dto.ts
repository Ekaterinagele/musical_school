import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateStudentDto {
  @IsOptional()
  @IsDateString({}, { message: 'Дата рождения должна быть в формате даты' })
  birth?: string;

  @IsOptional()
  @IsString({ message: 'Телефон должен быть строкой' })
  @MaxLength(20, { message: 'Телефон не может быть длиннее 20 символов' })
  phone?: string;
}