import { IsNotEmpty, IsString, MaxLength, IsOptional, Matches } from 'class-validator';

export class CreateInstrumentDto {
  @IsString({ message: 'Название должно быть строкой' })
  @IsNotEmpty({ message: 'Название не может быть пустым' })
  @MaxLength(100, { message: 'Название не может быть длиннее 100 символов' })
  name: string;

  @IsOptional()
  @IsString({ message: 'Тип должен быть строкой' })
  type?: string;

  @IsOptional()
  @IsString({ message: 'Описание должно быть строкой' })
  description?: string;

  @IsOptional()
  @IsString({ message: 'Серийный номер должен быть строкой' })
  number?: string;

  @IsOptional()
  @Matches(/^(В наличии|В аренде|На ремонте)$/, {
    message: 'Статус должен быть: "В наличии", "В аренде" или "На ремонте"',
  })
  status?: string;

  @IsOptional()
  @Matches(/^\/uploads\/products\/[\w-]+\.(jpg|png|webp)$/, {
    message: 'Изображение нужно сначала загрузить через POST /api/upload/image',
  })
  url_image?: string;
}