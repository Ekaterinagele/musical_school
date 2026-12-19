import { Column, DataType, DefaultScope, Model, Table } from 'sequelize-typescript';
import { Role } from '../common/enums/role.enum.js';

@DefaultScope(() => ({
  attributes: { exclude: ['password'] },
}))
@Table({ tableName: 'user', timestamps: false })
export class User extends Model {
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING(50), allowNull: false, unique: true })
  declare username: string;

  @Column({ type: DataType.STRING(150), allowNull: false })
  declare password: string;

  @Column({
    type: DataType.ENUM(...(Object.values(Role) as string[])),
    allowNull: false,
    defaultValue: Role.Student,
  })
  declare role: Role;

  @Column({ type: DataType.STRING(20), allowNull: false })
  declare firstname: string;

  @Column({ type: DataType.STRING(20), allowNull: false })
  declare lastname: string;

  @Column({ type: DataType.STRING(20) })
  declare middlename: string | null;
}