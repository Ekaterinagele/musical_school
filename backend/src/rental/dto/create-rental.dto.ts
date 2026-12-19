import { IsInt, IsNotEmpty, IsDateString, IsOptional } from 'class-validator';

export class CreateRentalDto {
  @IsInt({ message: 'ID ученика должен быть целым числом' })
  @IsNotEmpty({ message: 'ID ученика не может быть пустым' })
  student_id: number;

  @IsInt({ message: 'ID инструмента должен быть целым числом' })
  @IsNotEmpty({ message: 'ID инструмента не может быть пустым' })
  instrument_id: number;

  @IsDateString({}, { message: 'Дата выдачи должна быть в формате даты' })
  taken: string;

  @IsOptional()
  @IsDateString({}, { message: 'Дата возврата должна быть в формате даты' })
  returned?: string;
}