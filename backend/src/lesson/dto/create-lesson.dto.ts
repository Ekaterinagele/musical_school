import { IsInt, IsNotEmpty, IsOptional, IsDateString, Min } from 'class-validator';

export class CreateLessonDto {
  @IsInt({ message: 'ID преподавателя должен быть целым числом' })
  @IsNotEmpty({ message: 'ID преподавателя не может быть пустым' })
  teacher_id: number;

  @IsInt({ message: 'ID ученика должен быть целым числом' })
  @IsNotEmpty({ message: 'ID ученика не может быть пустым' })
  student_id: number;

  @IsOptional()
  @IsInt({ message: 'ID инструмента должен быть целым числом' })
  instrument_id?: number;

  @IsDateString({}, { message: 'Время должно быть в формате даты (например, 2026-12-10T15:00:00)' })
  time: string;

  @IsOptional()
  @IsInt({ message: 'Длительность должна быть целым числом' })
  @Min(15, { message: 'Длительность занятия должна быть не меньше 15 минут' })
  duration?: number;
}