import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Usa a estratégia 'jwt' — dispara JwtStrategy.validate()
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}