import { Column, DataType, Model, Table, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Teacher } from '../teacher/teacher.model.js';
import { Student } from '../student/student.model.js';
import { Instrument } from '../instrument/instrument.model.js';

@Table({ tableName: 'lesson', timestamps: false })
export class Lesson extends Model {
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  declare id: number;

  @ForeignKey(() => Teacher)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare teacher_id: number;

  @ForeignKey(() => Student)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare student_id: number;

  @ForeignKey(() => Instrument)
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare instrument_id: number;

  @Column({ type: DataType.DATE, allowNull: false })
  declare time: Date;

  @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 60 })
  declare duration: number;

  @BelongsTo(() => Teacher)
  declare teacher: Teacher;

  @BelongsTo(() => Student)
  declare student: Student;

  @BelongsTo(() => Instrument)
  declare instrument: Instrument;
}