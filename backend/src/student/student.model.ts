import { BelongsTo, Column, DataType, ForeignKey, Model, Table } from 'sequelize-typescript';
import { User } from '../users/users.model.js';

@Table({ tableName: 'student', timestamps: false })
export class Student extends Model {
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  declare id: number;

  @ForeignKey(() => User)
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare user_id: number | null;

  @Column({ type: DataType.DATE })
  declare birth: Date;

  @Column({ type: DataType.STRING(20) })
  declare phone: string;

  @BelongsTo(() => User)
  declare user: User;
}