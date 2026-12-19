import { Column, DataType, Model, Table } from 'sequelize-typescript';

@Table({ tableName: 'instrument', timestamps: false })
export class Instrument extends Model {
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING(100), allowNull: false })
  declare name: string;

  @Column({ type: DataType.STRING(50) })
  declare type: string;

  @Column({ type: DataType.STRING(50), unique: true })
  declare number: string;

  @Column({
    type: DataType.ENUM('В наличии', 'В аренде', 'На ремонте'),
    allowNull: false,
    defaultValue: 'В наличии',
  })
  declare status: string;

  @Column({ type: DataType.TEXT })
  declare description: string | null; 

  @Column({ type: DataType.STRING(255) })
  declare url_image: string | null;
}