import { Role } from '../../common/enums/role.enum.js';

// Данные, которые хранятся в токене
export interface JwtPayload {
    sub: number;      // id пользователя (sub — стандартное имя поля «subject»)
    username: string;
    role: Role;
}