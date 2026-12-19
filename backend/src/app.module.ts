import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { InstrumentModule } from './instrument/instrument.module.js';
import { StudentModule } from './student/student.module.js';
import { TeacherModule } from './teacher/teacher.module.js';
import { LessonModule } from './lesson/lesson.module.js';
import { RentalModule } from './rental/rental.module.js';
import { UploadModule } from './upload/upload.module.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';

@Module({
    imports: [
        // Загружает переменные из файла .env.
        // isGlobal: true — ConfigService будет доступен во всех модулях без повторного импорта
        ConfigModule.forRoot({ isGlobal: true }),

        // Подключение к базе данных.
        // forRootAsync позволяет получить настройки из ConfigService через внедрение зависимостей
        SequelizeModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                // СУБД: 'mysql' или 'postgres' — задаётся в .env, остальной код от неё не зависит
                dialect: config.get<'mysql' | 'postgres'>('DB_DIALECT', 'mysql'),
                host: config.get<string>('DB_HOST'),
                port: Number(config.get('DB_PORT')),
                username: config.get<string>('DB_USER'),
                password: config.get<string>('DB_PASSWORD'),
                database: config.get<string>('DB_NAME'),
                timezone: '+8:00',
                autoLoadModels: true,
                synchronize: true,
                logging: false,
            }),
        }),
        InstrumentModule,
        StudentModule,
        TeacherModule,
        LessonModule,
        RentalModule,
        UploadModule,
        UsersModule,
        AuthModule,
    ],
    controllers: [AppController],
    providers: [AppService],
})
export class AppModule {}