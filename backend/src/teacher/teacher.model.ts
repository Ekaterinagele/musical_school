import { BelongsTo, Column, DataType, ForeignKey, Model, Table } from 'sequelize-typescript';
import { User } from '../users/users.model.js';

@Table({ tableName: 'teacher', timestamps: false })
export class Teacher extends Model {
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  declare id: number;

  @ForeignKey(() => User)
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare user_id: number | null;

  @Column({ type: DataType.STRING(100) })
  declare subject: string;

  @Column({ type: DataType.INTEGER })
  declare years: number;

  @BelongsTo(() => User)
  declare user: User;
}