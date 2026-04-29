import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({
      usernameField: 'email', // diz ao passport-local para usar "email" em vez de "username"
    });
  }

  // Chamado automaticamente pelo guard antes da rota de login
  async validate(email: string, senha: string) {
    const usuario = await this.authService.validarUsuario(email, senha);
    if (!usuario) {
      throw new UnauthorizedException('Credenciais inválidas');
    }
    // O retorno é anexado em req.user
    return usuario;
  }
}