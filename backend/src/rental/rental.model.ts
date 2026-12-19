import { Column, DataType, Model, Table, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Student } from '../student/student.model.js';
import { Instrument } from '../instrument/instrument.model.js';

@Table({ tableName: 'rental', timestamps: false })
export class Rental extends Model {
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  declare id: number;

  @ForeignKey(() => Student)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare student_id: number;

  @ForeignKey(() => Instrument)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare instrument_id: number;

  @Column({ type: DataType.DATE, allowNull: false })
  declare taken: Date;

  @Column({ type: DataType.DATE, allowNull: true })
  declare returned: Date | null;

  @BelongsTo(() => Student)
  declare student: Student;

  @BelongsTo(() => Instrument)
  declare instrument: Instrument;
}