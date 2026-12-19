import { IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  @MinLength(3, { message: 'Логин должен содержать не менее 3 символов' })
  @MaxLength(50, { message: 'Логин не может быть длиннее 50 символов' })
  username: string;

  @IsString()
  @MinLength(6, { message: 'Пароль должен содержать не менее 6 символов' })
  password: string;

  @IsString()
  @IsNotEmpty({ message: 'Укажите имя' })
  @MaxLength(50)
  firstname: string;

  @IsString()
  @IsNotEmpty({ message: 'Укажите фамилию' })
  @MaxLength(50)
  lastname: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  middlename?: string;
}