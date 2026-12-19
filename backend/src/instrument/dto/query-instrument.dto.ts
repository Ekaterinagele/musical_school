import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min, IsString } from 'class-validator';

export class QueryInstrumentDto {
  @IsOptional()
  @IsString({ message: 'Поиск должен быть строкой' })
  search?: string;

  @IsOptional()
  @IsString({ message: 'Статус должен быть строкой' })
  status?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}