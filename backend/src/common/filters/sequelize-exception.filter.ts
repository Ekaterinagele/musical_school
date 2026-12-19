import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import {
    BaseError,
    ForeignKeyConstraintError,
    UniqueConstraintError,
    ValidationError,
} from 'sequelize';

@Catch(BaseError)
export class SequelizeExceptionFilter implements ExceptionFilter {
    catch(exception: BaseError, host: ArgumentsHost) {
        const response = host.switchToHttp().getResponse<Response>();

        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message: string | string[] = 'Ошибка при работе с базой данных';

        if (exception instanceof UniqueConstraintError) {
            status = HttpStatus.CONFLICT;
            message = 'Запись с такими данными уже существует';
        } else if (exception instanceof ForeignKeyConstraintError) {
            status = HttpStatus.BAD_REQUEST;
            message = 'Связанная запись не найдена или используется в других таблицах';
        } else if (exception instanceof ValidationError) {
            status = HttpStatus.BAD_REQUEST;
            message = exception.errors.map((e) => e.message);
        } else {
            console.error(exception);
        }

        response.status(status).json({
            statusCode: status,
            message,
            error: exception.name,
        });
    }
}