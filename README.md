# Запуск веб-приложения: "Музыкальная школа"

Курсовая по дисциплине «Разработка веб-приложений».

## Требования к ПО

Node.js версия 20 и выше, PostgreSQL с pgAdmin (или psql), VS Code с двумя терминалами — один для backend, второй для frontend.

## 1. База данных

Откройте pgAdmin, создайте базу `musical_school` (Databases → Create → Database, Owner: postgres) и восстановите её из файла `musical_school_db.sql` (правой кнопкой по базе → Restore, Filename: `musical_school_db.sql`, Format: Plain, Restore). После этого в `Schemas → public → Tables` должны быть таблицы: `user`, `student`, `teacher`, `instrument`, `lesson`, `rental`.

## 2. Backend

В первом терминале перейдите в коллекцию `backend` при помощи команды: `cd backend`, установите зависимости (`npm install`), создайте `.env` с настройками подключения к PostgreSQL и `JWT_SECRET`, запустите `npm run start:dev`.

API: http://localhost:3000/api  
Swagger: http://localhost:3000/api/docs

## 3. Frontend

Во втором терминале перейдите в коллекцию `frontend` при помощи команды: `cd frontend`, установите зависимости (`npm install`) и запустите `npm run dev`. Откройте http://localhost:5173.

## 4. Проверка

Зарегистрируйтесь, войдите в систему. После входа работают разделы «Аренда» (каталог инструментов с поиском) и «Расписание» (недельная таблица занятий).

## 5. Остановка

В каждом терминале нажмите `Ctrl + C`.
