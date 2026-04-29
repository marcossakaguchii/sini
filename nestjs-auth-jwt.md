# Autenticação JWT com NestJS

> Guia completo de referência: fundamentos, teoria e implementação passo a passo integrada ao CRUD de Produtos.

---

## Por que Auth JWT?

### O problema do HTTP Stateless

O protocolo HTTP é **stateless** — cada requisição é independente e o servidor não lembra quem você é. Isso cria um problema: como identificar um usuário autenticado nas próximas requisições sem pedir login toda vez?

Existem duas soluções tradicionais:

| Abordagem | Como funciona | Problema |
|-----------|--------------|----------|
| **Session/Cookie** | Servidor guarda sessão em memória/banco, envia cookie pro cliente | Servidor precisa manter estado; difícil de escalar horizontalmente |
| **JWT** | Servidor gera um token assinado, cliente guarda e envia em cada requisição | Servidor **não guarda nada** — o token carrega tudo |

---

## O que é JWT?

**JWT (JSON Web Token)** é um padrão aberto ([RFC 7519](https://datatracker.ietf.org/doc/html/rfc7519)) que define um formato compacto e seguro para transmitir informações como um objeto JSON assinado digitalmente.

### Anatomia de um JWT

Um token JWT tem **3 partes** separadas por ponto (`.`):

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9   ← Header
.eyJzdWIiOjEsImVtYWlsIjoiam9hb0B0ZXN0ZS5jb20iLCJpYXQiOjE3MDE...  ← Payload
.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c   ← Signature
```

#### 1. Header (cabeçalho)
```json
{
  "alg": "HS256",   // algoritmo de assinatura
  "typ": "JWT"      // tipo do token
}
```

#### 2. Payload (carga útil — os dados)
```json
{
  "sub": 1,                    // subject: ID do usuário
  "email": "joao@teste.com",
  "iat": 1701388800,           // issued at: quando foi gerado (Unix timestamp)
  "exp": 1701392400            // expiration: quando expira
}

```
> Os campos do payload são chamados de **claims** (afirmações). `sub`, `iat` e `exp` são claims padrão do RFC 7519.

#### 3. Signature (assinatura)
```
HMACSHA256(
  base64(header) + "." + base64(payload),
  SECRET_KEY   ← chave secreta que só o servidor conhece
)
```

A assinatura **garante a integridade**: se alguém modificar o payload, a assinatura não vai bater e o servidor rejeita o token.

> ⚠️ **JWT não é criptografia!** O payload é apenas codificado em Base64 — qualquer pessoa pode decodificá-lo. Nunca coloque senhas ou dados sensíveis no payload.

---

## Fluxo de Autenticação JWT

```
Cliente                         Servidor
  │                                │
  │  POST /auth/login              │
  │  { email, senha }  ──────────► │
  │                                │  1. Valida email/senha no banco
  │                                │  2. Gera JWT assinado com SECRET
  │  ◄────────────── { token }     │
  │                                │
  │  GET /produtos                 │
  │  Authorization: Bearer <token> │
  │  ──────────────────────────► │
  │                                │  3. Valida assinatura do token
  │                                │  4. Extrai dados do payload
  │  ◄──────────────── [ dados ]   │
```

**Passos:**
1. Usuário envia credenciais → servidor valida e **gera um JWT**
2. Cliente armazena o token (localStorage, sessionStorage, memória)
3. Em cada requisição protegida, cliente envia o token no header `Authorization: Bearer <token>`
4. Servidor valida a assinatura do token — se válida, processa a requisição

---

## Estratégias do Passport.js

O NestJS usa o **Passport.js** como middleware de autenticação. O Passport trabalha com "estratégias" — plugins que definem como autenticar.

| Estratégia | Quando usar |
|-----------|-------------|
| `passport-local` | Valida email/senha (login) |
| `passport-jwt` | Valida o token JWT nas rotas protegidas |

---

## Implementação Passo a Passo

### Pré-requisito

Este guia parte do projeto CRUD de Produtos já funcionando. A auth será adicionada como um módulo independente.

---

### Passo 1 — Instalar as dependências

```bash
# Passport + estratégias
npm install @nestjs/passport passport passport-local passport-jwt

# JWT
npm install @nestjs/jwt

# Bcrypt para hash de senha
npm install bcrypt

# Tipos TypeScript
npm install -D @types/passport-local @types/passport-jwt @types/bcrypt
```

---

### Passo 2 — Variáveis de ambiente

Adicione no `.env`:

```env
# ...suas variáveis de banco de dados existentes...

JWT_SECRET=sua_chave_secreta_super_forte_aqui
JWT_EXPIRES_IN=3600s
```

> Use uma chave longa e aleatória em produção. Nunca comite o `.env` no Git.

---

### Passo 3 — Entidade de Usuário

Crie `src/usuario/usuario.entity.ts`:

```typescript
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
```

---

### Passo 4 — DTOs de Auth

Crie `src/auth/dto/registrar.dto.ts`:

```typescript
import { IsEmail, IsString, MinLength, MaxLength, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegistrarDto {
  @ApiProperty({ example: 'joao@email.com', description: 'Email do usuário' })
  @IsEmail({}, { message: 'Email inválido' })
  email: string;

  @ApiProperty({ example: 'senha123', description: 'Senha (mínimo 6 caracteres)' })
  @IsString()
  @MinLength(6, { message: 'Senha deve ter no mínimo 6 caracteres' })
  @MaxLength(50)
  senha: string;

  @ApiPropertyOptional({ example: 'João Silva', description: 'Nome do usuário' })
  @IsString()
  @IsOptional()
  nome?: string;
}
```

Crie `src/auth/dto/login.dto.ts`:

```typescript
import { IsEmail, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'joao@email.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'senha123' })
  @IsString()
  senha: string;
}
```

---

### Passo 5 — Interface do Payload JWT

Crie `src/auth/interfaces/jwt-payload.interface.ts`:

```typescript
// Define a "forma" dos dados que ficam dentro do token JWT
export interface JwtPayload {
  sub: number;   // ID do usuário (padrão RFC 7519)
  email: string;
}
```

---

### Passo 6 — Estratégia Local (validar login)

Crie `src/auth/strategies/local.strategy.ts`:

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
  super({
  usernameField: 'email',
  passwordField: 'senha', // ← ADICIONAR isso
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
```

---

### Passo 7 — Estratégia JWT (validar token)

Crie `src/auth/strategies/jwt.strategy.ts`:

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private config: ConfigService) {
    super({
      // Extrai o token do header Authorization: Bearer <token>
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      // Rejeita tokens expirados automaticamente
      ignoreExpiration: false,
      // Chave para verificar a assinatura
      secretOrKey: config.get<string>('JWT_SECRET') ?? 'fallback_secret',
    });
  }

  // Chamado pelo guard após validar a assinatura
  // O payload já vem decodificado e verificado
  async validate(payload: JwtPayload) {
    if (!payload.sub || !payload.email) {
      throw new UnauthorizedException('Token inválido');
    }
    // O retorno é anexado em req.user — disponível nos controllers
    return { id: payload.sub, email: payload.email };
  }
}
```

---

### Passo 8 — Guards

Os guards decidem se uma requisição pode prosseguir.

Crie `src/auth/guards/local-auth.guard.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Usa a estratégia 'local' — dispara LocalStrategy.validate()
@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {}
```

Crie `src/auth/guards/jwt-auth.guard.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Usa a estratégia 'jwt' — dispara JwtStrategy.validate()
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
```

---

### Passo 9 — Decorator @UsuarioAtual

Crie `src/auth/decorators/usuario-atual.decorator.ts`:

```typescript
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

// Decorator personalizado para injetar o usuário autenticado direto no controller
export const UsuarioAtual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user; // populado pelo JwtStrategy.validate()
  },
);
```

---

### Passo 10 — AuthService

Crie `src/auth/auth.service.ts`:

```typescript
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
```

---

### Passo 11 — AuthController

Crie `src/auth/auth.controller.ts`:

```typescript
import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,       // ← ADICIONAR
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegistrarDto } from './dto/registrar.dto';
import { LoginDto } from './dto/login.dto';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UsuarioAtual } from './decorators/usuario-atual.decorator';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('registrar')
  @ApiOperation({ summary: 'Registra um novo usuário' })
  @ApiResponse({ status: 201, description: 'Usuário criado com sucesso.' })
  @ApiResponse({ status: 409, description: 'Email já cadastrado.' })
  registrar(@Body() dto: RegistrarDto) {
    return this.authService.registrar(dto);
  }

  @Post('login')
  @UseGuards(LocalAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Realiza login e retorna o JWT' })
  @ApiBody({ type: LoginDto })   // ← ESSENCIAL: sem isso o Swagger não mostra o body
  @ApiResponse({ status: 200, description: 'Login bem-sucedido.' })
  @ApiResponse({ status: 401, description: 'Credenciais inválidas.' })
  login(@Request() req: any) {
    return this.authService.login(req.user);
  }

  @Get('perfil')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Retorna dados do usuário autenticado' })
  @ApiResponse({ status: 200, description: 'Perfil retornado.' })
  @ApiResponse({ status: 401, description: 'Token inválido ou ausente.' })
  perfil(@UsuarioAtual() usuario: { id: number; email: string }) {
    return this.authService.perfil(usuario.id);
  }
}
```

---

### Passo 12 — AuthModule

Crie `src/auth/auth.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { Usuario } from '../usuario/usuario.entity';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { LocalStrategy } from './strategies/local.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    TypeOrmModule.forFeature([Usuario]),
    PassportModule,

    // Configura o JwtModule com dados do .env
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: parseInt(config.get<string>('JWT_EXPIRES_IN') ?? '3600'),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, LocalStrategy, JwtStrategy],
  // exporta para outros módulos usarem
})
export class AuthModule {}
```

---

### Passo 13 — Registrar o AuthModule no AppModule

Edite `src/app.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProdutoModule } from './produto/produto.module';
import { AuthModule } from './auth/auth.module'; // ← ADICIONAR

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST'),
        port: parseInt(config.get<string>('DB_PORT') ?? '3306', 10),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASS'),
        database: config.get<string>('DB_NAME'),
        autoLoadEntities: true,
        synchronize: true,
      }),
    }),
    ProdutoModule,
    AuthModule, // ← ADICIONAR
  ],
})
export class AppModule {}
```

---

### Passo 14 — Proteger o CRUD de Produtos

Agora vamos proteger as rotas de produtos com JWT. Edite `src/produto/produto.controller.ts`:

```typescript
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseGuards, // ← ADICIONAR
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth, // ← ADICIONAR
} from '@nestjs/swagger';
import { ProdutoService } from './produto.service';
import { CriarProdutoDto } from './dto/criar-produto.dto';
import { AtualizarProdutoDto } from './dto/atualizar-produto.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'; // ← ADICIONAR

@ApiTags('Produtos')
@ApiBearerAuth()          // ← Informa ao Swagger que o módulo todo usa Bearer Token
@UseGuards(JwtAuthGuard)  // ← Protege TODAS as rotas do controller com JWT
@Controller('produtos')
export class ProdutoController {
  constructor(private readonly produtoService: ProdutoService) {}

  @Post()
  @ApiOperation({ summary: 'Cria um novo produto' })
  @ApiResponse({ status: 201, description: 'Produto criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos.' })
  @ApiResponse({ status: 401, description: 'Não autorizado.' }) // ← ADICIONAR
  criar(@Body() dto: CriarProdutoDto) {
    return this.produtoService.criar(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista todos os produtos' })
  @ApiResponse({ status: 200, description: 'Lista retornada com sucesso.' })
  @ApiResponse({ status: 401, description: 'Não autorizado.' })
  listar() {
    return this.produtoService.listar();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Busca um produto pelo ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Produto encontrado.' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado.' })
  @ApiResponse({ status: 401, description: 'Não autorizado.' })
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.produtoService.buscarPorId(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Atualiza um produto pelo ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Produto atualizado.' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado.' })
  @ApiResponse({ status: 401, description: 'Não autorizado.' })
  atualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AtualizarProdutoDto,
  ) {
    return this.produtoService.atualizar(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove um produto pelo ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Produto removido.' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado.' })
  @ApiResponse({ status: 401, description: 'Não autorizado.' })
  remover(@Param('id', ParseIntPipe) id: number) {
    return this.produtoService.remover(id);
  }
}
```

---

### Passo 15 — Configurar o Swagger para suportar JWT

Edite `src/main.ts`:

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('API de Produtos')
    .setDescription('CRUD de produtos com NestJS + TypeORM + MySQL + Auth JWT')
    .setVersion('2.0')
    // ↓ Adiciona suporte a Bearer Token na UI do Swagger
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(3000);
  console.log('🚀 Servidor rodando em http://localhost:3000');
  console.log('📄 Swagger em http://localhost:3000/api/docs');
}
bootstrap();
```

---

## Estrutura Final do Projeto

```
crud-produto/
├── src/
│   ├── auth/
│   │   ├── decorators/
│   │   │   └── usuario-atual.decorator.ts
│   │   ├── dto/
│   │   │   ├── login.dto.ts
│   │   │   └── registrar.dto.ts
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts
│   │   │   └── local-auth.guard.ts
│   │   ├── interfaces/
│   │   │   └── jwt-payload.interface.ts
│   │   ├── strategies/
│   │   │   ├── jwt.strategy.ts
│   │   │   └── local.strategy.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.module.ts
│   │   └── auth.service.ts
│   ├── produto/
│   │   ├── dto/
│   │   │   ├── criar-produto.dto.ts
│   │   │   └── atualizar-produto.dto.ts
│   │   ├── produto.controller.ts    ← protegido com @UseGuards(JwtAuthGuard)
│   │   ├── produto.entity.ts
│   │   ├── produto.module.ts
│   │   └── produto.service.ts
│   ├── usuario/
│   │   └── usuario.entity.ts
│   ├── app.module.ts
│   └── main.ts
├── .env
├── docker-compose.yml
└── package.json
```

---

## Testando com cURL

### 1. Registrar usuário
```bash
curl -X POST http://localhost:3000/auth/registrar \
  -H "Content-Type: application/json" \
  -d '{"email": "joao@teste.com", "senha": "senha123", "nome": "João"}'
```

Resposta:
```json
{ "mensagem": "Usuário criado com sucesso" }
```

### 2. Fazer login e obter o token
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "joao@teste.com", "senha": "senha123"}'
```

Resposta:
```json
{ "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." }
```

### 3. Usar o token nas rotas protegidas
```bash
# Salve o token em uma variável
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Listar produtos (agora precisa do token)
curl http://localhost:3000/produtos \
  -H "Authorization: Bearer $TOKEN"

# Criar produto
curl -X POST http://localhost:3000/produtos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"nome": "Notebook", "preco": 4999.99, "estoque": 10}'
```

### 4. Sem token → 401
```bash
curl http://localhost:3000/produtos
# Resposta: { "statusCode": 401, "message": "Unauthorized" }
```

### 5. Ver perfil do usuário autenticado
```bash
curl http://localhost:3000/auth/perfil \
  -H "Authorization: Bearer $TOKEN"
```

---

## Resumo das Rotas

| Método | Rota | Proteção | Descrição |
|--------|------|----------|-----------|
| POST | `/auth/registrar` | Pública | Cria um novo usuário |
| POST | `/auth/login` | Pública | Retorna o JWT |
| GET | `/auth/perfil` | JWT | Dados do usuário logado |
| POST | `/produtos` | JWT | Cria produto |
| GET | `/produtos` | JWT | Lista produtos |
| GET | `/produtos/:id` | JWT | Busca produto |
| PUT | `/produtos/:id` | JWT | Atualiza produto |
| DELETE | `/produtos/:id` | JWT | Remove produto |

---

## Como usar no Swagger (UI)

1. Acesse `http://localhost:3000/api/docs`
2. Faça `POST /auth/login` com suas credenciais
3. Copie o `access_token` da resposta
4. Clique em **Authorize** (cadeado) no topo da página
5. Cole o token no campo **Bearer** e clique em Authorize
6. Agora todas as requisições enviadas pelo Swagger incluem o token automaticamente

---

## Conceitos Aprendidos

| Conceito | Papel |
|----------|-------|
| **JWT** | Token stateless que carrega as informações do usuário assinadas |
| **Passport.js** | Middleware de autenticação plugável via estratégias |
| **LocalStrategy** | Valida email/senha na rota de login |
| **JwtStrategy** | Valida e decodifica o token JWT nas rotas protegidas |
| **Guards** | Interceptam requisições antes de chegar no controller |
| **Bcrypt** | Faz o hash seguro da senha antes de salvar no banco |
| **Payload (claims)** | Dados codificados dentro do token (`sub`, `email`, `exp`, `iat`) |
| **Bearer Token** | Padrão de envio do JWT no header `Authorization` |
| **`@UseGuards`** | Aplica o guard em um controller ou rota específica |
| **`@UsuarioAtual`** | Decorator customizado para acessar os dados do usuário logado |

---

> Desenvolvido com fins didáticos 🎓 — NestJS + Passport + JWT + Bcrypt
