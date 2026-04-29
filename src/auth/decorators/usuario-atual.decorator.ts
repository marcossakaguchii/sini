import { createParamDecorator, ExecutionContext } from '@nestjs/common';

// Decorator personalizado para injetar o usuário autenticado direto no controller
export const UsuarioAtual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user; // populado pelo JwtStrategy.validate()
  },
);