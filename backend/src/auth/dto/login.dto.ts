import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty({ message: 'Укажите логин' })
  username: string;

  @IsString()
  @IsNotEmpty({ message: 'Укажите пароль' })
  password: string;
}