import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 150 })
  email: string;

  // Armazenamos o hash, nunca a senha em texto puro
  @Column()
  senhaHash: string;

  @Column({ length: 100, nullable: true })
  nome: string;

  @CreateDateColumn()
  criadoEm: Date;
}