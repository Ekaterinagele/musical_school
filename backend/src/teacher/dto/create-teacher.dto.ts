import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateTeacherDto {
  @IsString({ message: 'Предмет должен быть строкой' })
  @IsNotEmpty({ message: 'Предмет не может быть пустым' })
  @MaxLength(100, { message: 'Предмет не может быть длиннее 100 символов' })
  subject: string;

  @IsOptional()
  @IsInt({ message: 'Стаж должен быть целым числом' })
  years?: number;
}