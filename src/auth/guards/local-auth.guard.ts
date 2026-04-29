import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Usa a estratégia 'local' — dispara LocalStrategy.validate()
@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {}