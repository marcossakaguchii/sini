import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Usuario } from '../usuario/usuario.entity';
import { RegistrarDto } from './dto/registrar.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Usuario)
    private usuarioRepository: Repository<Usuario>,
    private jwtService: JwtService,
  ) {}

  // Registra um novo usuário
  async registrar(dto: RegistrarDto): Promise<{ mensagem: string }> {
    // Verifica se o email já está em uso
    const emailExistente = await this.usuarioRepository.findOneBy({
      email: dto.email,
    });
    if (emailExistente) {
      throw new ConflictException('Email já cadastrado');
    }

    // Nunca salvar a senha em texto puro — sempre hash
    // O número 10 é o "salt rounds" — quanto maior, mais seguro e mais lento
    const senhaHash = await bcrypt.hash(dto.senha, 10);

    const usuario = this.usuarioRepository.create({
      email: dto.email,
      senhaHash,
      nome: dto.nome,
    });

    await this.usuarioRepository.save(usuario);

    return { mensagem: 'Usuário criado com sucesso' };
  }

  // Valida credenciais — usado pela LocalStrategy
async validarUsuario(email: string, senha: string): Promise<Usuario | null> {
  console.log('validando:', email, senha); // ← adicione temporariamente para debugar

  const usuario = await this.usuarioRepository.findOneBy({ email });
  console.log('usuário encontrado:', usuario); // ← veja se encontra

  if (!usuario) return null;

  const senhaCorreta = await bcrypt.compare(senha, usuario.senhaHash);
  console.log('senha correta:', senhaCorreta); // ← veja se o bcrypt bate

  if (!senhaCorreta) return null;

  return usuario;
}

  // Gera o JWT após login bem-sucedido
  async login(usuario: Usuario): Promise<{ access_token: string }> {
    const payload: JwtPayload = {
      sub: usuario.id,
      email: usuario.email,
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  // Retorna o perfil do usuário logado (sem a senha)
  async perfil(id: number) {
    const usuario = await this.usuarioRepository.findOneBy({ id });
    if (!usuario) {
      throw new UnauthorizedException('Usuário não encontrado');
    }

    // Desestruturação para excluir senhaHash da resposta
    const { senhaHash: _, ...perfil } = usuario;
    return perfil;
  }
}