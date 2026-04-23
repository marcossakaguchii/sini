# CRUD de Produto com NestJS + MySQL + Docker

> Guia completo e didático para criar um CRUD da entidade **Produto** do zero.

---

## Pré-requisitos

- Node.js >= 18
- npm >= 9
- Docker e Docker Compose instalados

---

## 1. Criando o Projeto

```bash
# Instala o CLI do NestJS globalmente
npm install -g @nestjs/cli

# Cria o projeto
nest new crud-produto

# Escolha: npm (quando perguntado pelo package manager)

# Entra na pasta
cd crud-produto
```

---

## 2. Instalando as Dependências

```bash
# TypeORM + driver MySQL
npm install @nestjs/typeorm typeorm mysql2

# Validação e transformação de dados
npm install class-validator class-transformer

# Variáveis de ambiente
npm install @nestjs/config
```

---

## 3. Docker Compose com MySQL

Crie o arquivo `docker-compose.yml` na raiz do projeto:

```yaml
version: '3.8'

services:
  mysql:
    image: mysql:8.0
    container_name: mysql_crud
    restart: always
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: crud_produto
      MYSQL_USER: root
      MYSQL_PASSWORD: root
    ports:
      - '3306:3306'
    volumes:
      - mysql_data:/var/lib/mysql

volumes:
  mysql_data:
```

Suba o banco:

```bash
docker-compose up -d
```

---

## 4. Variáveis de Ambiente

Crie o arquivo `.env` na raiz:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=root
DB_NAME=crud_produto
```

---

## 5. Configurando o AppModule

Edite `src/app.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProdutoModule } from './produto/produto.module';

@Module({
  imports: [
    // Carrega o .env globalmente
    ConfigModule.forRoot({ isGlobal: true }),

    // Configura a conexão com o MySQL via TypeORM
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST'),
        // config.get() pode retornar undefined — usamos ?? para garantir um fallback
        port: parseInt(config.get<string>('DB_PORT') ?? '3306', 10),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASS'),
        database: config.get<string>('DB_NAME'),
        autoLoadEntities: true,  // carrega entidades automaticamente
        synchronize: true,        // cria/atualiza tabelas automaticamente (só dev!)
      }),
    }),

    ProdutoModule,
  ],
})
export class AppModule {}
```

> ⚠️ **Atenção:** `synchronize: true` é prático para estudo, mas nunca use em produção. Use migrations.

---

## 6. Gerando o Módulo de Produto

O CLI do NestJS gera tudo automaticamente:

```bash
nest generate module produto
nest generate controller produto
nest generate service produto
```

Estrutura gerada em `src/produto/`:

```
src/
└── produto/
    ├── produto.module.ts
    ├── produto.controller.ts
    └── produto.service.ts
```

---

## 7. Entidade Produto

Crie `src/produto/produto.entity.ts`:

```typescript
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('produtos') // nome da tabela no banco
export class Produto {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  nome: string;

  @Column({ type: 'text', nullable: true })
  descricao: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  preco: number;

  @Column({ default: 0 })
  estoque: number;

  @CreateDateColumn()
  criadoEm: Date;

  @UpdateDateColumn()
  atualizadoEm: Date;
}
```

---

## 8. DTOs (Data Transfer Objects)

Os DTOs definem e validam os dados que chegam pela requisição.

### 8.1 Criar Produto

Crie `src/produto/dto/criar-produto.dto.ts`:

```typescript
import { IsString, IsNumber, IsOptional, Min, MaxLength } from 'class-validator';

export class CriarProdutoDto {
  @IsString()
  @MaxLength(100)
  nome: string;

  @IsString()
  @IsOptional()
  descricao?: string;

  @IsNumber()
  @Min(0)
  preco: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  estoque?: number;
}
```

### 8.2 Atualizar Produto

Crie `src/produto/dto/atualizar-produto.dto.ts`:

```typescript
import { PartialType } from '@nestjs/mapped-types';
import { CriarProdutoDto } from './criar-produto.dto';

// PartialType torna todos os campos opcionais (perfeito para PATCH)
export class AtualizarProdutoDto extends PartialType(CriarProdutoDto) {}
```

Instale a dependência do `PartialType`:

```bash
npm install @nestjs/mapped-types
```

---

## 9. Service

Edite `src/produto/produto.service.ts`:

```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Produto } from './produto.entity';
import { CriarProdutoDto } from './dto/criar-produto.dto';
import { AtualizarProdutoDto } from './dto/atualizar-produto.dto';

@Injectable()
export class ProdutoService {
  constructor(
    @InjectRepository(Produto)
    private readonly produtoRepository: Repository<Produto>,
  ) {}

  // CREATE
  async criar(dto: CriarProdutoDto): Promise<Produto> {
    const produto = this.produtoRepository.create(dto);
    return this.produtoRepository.save(produto);
  }

  // READ ALL
  async listar(): Promise<Produto[]> {
    return this.produtoRepository.find();
  }

  // READ ONE
  async buscarPorId(id: number): Promise<Produto> {
    const produto = await this.produtoRepository.findOneBy({ id });
    if (!produto) {
      throw new NotFoundException(`Produto #${id} não encontrado`);
    }
    return produto;
  }

  // UPDATE
  async atualizar(id: number, dto: AtualizarProdutoDto): Promise<Produto> {
    const produto = await this.buscarPorId(id); // já lança 404 se não existir
    Object.assign(produto, dto);
    return this.produtoRepository.save(produto);
  }

  // DELETE
  async remover(id: number): Promise<{ mensagem: string }> {
    const produto = await this.buscarPorId(id);
    await this.produtoRepository.remove(produto);
    return { mensagem: `Produto #${id} removido com sucesso` };
  }
}
```

---

## 10. Controller

Edite `src/produto/produto.controller.ts`:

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
} from '@nestjs/common';
import { ProdutoService } from './produto.service';
import { CriarProdutoDto } from './dto/criar-produto.dto';
import { AtualizarProdutoDto } from './dto/atualizar-produto.dto';

@Controller('produtos') // rota base: /produtos
export class ProdutoController {
  constructor(private readonly produtoService: ProdutoService) {}

  // POST /produtos
  @Post()
  criar(@Body() dto: CriarProdutoDto) {
    return this.produtoService.criar(dto);
  }

  // GET /produtos
  @Get()
  listar() {
    return this.produtoService.listar();
  }

  // GET /produtos/:id
  @Get(':id')
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.produtoService.buscarPorId(id);
  }

  // PUT /produtos/:id
  @Put(':id')
  atualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AtualizarProdutoDto,
  ) {
    return this.produtoService.atualizar(id, dto);
  }

  // DELETE /produtos/:id
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remover(@Param('id', ParseIntPipe) id: number) {
    return this.produtoService.remover(id);
  }
}
```

---

## 11. Module

Edite `src/produto/produto.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Produto } from './produto.entity';
import { ProdutoService } from './produto.service';
import { ProdutoController } from './produto.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Produto])], // registra a entidade
  controllers: [ProdutoController],
  providers: [ProdutoService],
})
export class ProdutoModule {}
```

---

## 12. Configurando o Swagger

O Swagger gera automaticamente uma interface visual para testar e documentar a API.

### 12.1 Instalando a dependência

```bash
npm install @nestjs/swagger
```

> O pacote `swagger-ui-express` já vem incluso como dependência interna do `@nestjs/swagger`.

---

### 12.2 Decorando os DTOs com `@ApiProperty`

Os decorators informam ao OpenAPI quais campos existem e o que cada um representa.

**`src/produto/dto/criar-produto.dto.ts`:**

```typescript
import { IsString, IsNumber, IsOptional, Min, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CriarProdutoDto {
  @ApiProperty({ example: 'Notebook Gamer', description: 'Nome do produto' })
  @IsString()
  @MaxLength(100)
  nome: string;

  @ApiPropertyOptional({ example: 'Processador i9, 32GB RAM', description: 'Descrição detalhada' })
  @IsString()
  @IsOptional()
  descricao?: string;

  @ApiProperty({ example: 4999.99, description: 'Preço do produto' })
  @IsNumber()
  @Min(0)
  preco: number;

  @ApiPropertyOptional({ example: 10, description: 'Quantidade em estoque', default: 0 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  estoque?: number;
}
```

> `@ApiProperty` → campo obrigatório no Swagger  
> `@ApiPropertyOptional` → campo opcional (equivale a `@ApiProperty({ required: false })`)

---

### 12.3 Decorando o Controller

**`src/produto/produto.controller.ts`:**

```typescript
import {
  Controller, Get, Post, Put, Delete,
  Param, Body, ParseIntPipe, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { ProdutoService } from './produto.service';
import { CriarProdutoDto } from './dto/criar-produto.dto';
import { AtualizarProdutoDto } from './dto/atualizar-produto.dto';

@ApiTags('Produtos') // agrupa as rotas na UI do Swagger
@Controller('produtos')
export class ProdutoController {
  constructor(private readonly produtoService: ProdutoService) {}

  @Post()
  @ApiOperation({ summary: 'Cria um novo produto' })
  @ApiResponse({ status: 201, description: 'Produto criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos.' })
  criar(@Body() dto: CriarProdutoDto) {
    return this.produtoService.criar(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista todos os produtos' })
  @ApiResponse({ status: 200, description: 'Lista retornada com sucesso.' })
  listar() {
    return this.produtoService.listar();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Busca um produto pelo ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Produto encontrado.' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado.' })
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.produtoService.buscarPorId(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Atualiza um produto pelo ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Produto atualizado.' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado.' })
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
  remover(@Param('id', ParseIntPipe) id: number) {
    return this.produtoService.remover(id);
  }
}
```

---

## 13. Habilitando a Validação Global e o Swagger

Edite `src/main.ts`:

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  // ✅ await obrigatório — NestFactory.create() é uma Promise
  const app = await NestFactory.create(AppModule);

  // Validação global com class-validator
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,            // remove campos não declarados no DTO
      forbidNonWhitelisted: true, // retorna erro se vier campo extra
      transform: true,            // converte tipos automaticamente
    }),
  );

  // Configuração do Swagger / OpenAPI
  const config = new DocumentBuilder()
    .setTitle('API de Produtos')
    .setDescription('CRUD completo de produtos com NestJS + TypeORM + MySQL')
    .setVersion('1.0')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
  // 📄 Swagger disponível em: http://localhost:3000/api/docs

  await app.listen(3000);
  console.log('🚀 Servidor rodando em http://localhost:3000');
  console.log('📄 Swagger em http://localhost:3000/api/docs');
}
bootstrap();
```

---

## 14. Estrutura Final do Projeto

```
crud-produto/
├── src/
│   ├── produto/
│   │   ├── dto/
│   │   │   ├── criar-produto.dto.ts
│   │   │   └── atualizar-produto.dto.ts
│   │   ├── produto.controller.ts
│   │   ├── produto.entity.ts
│   │   ├── produto.module.ts
│   │   └── produto.service.ts
│   ├── app.module.ts
│   └── main.ts
├── .env
├── docker-compose.yml
├── package.json
└── tsconfig.json
```

---

## 15. Rodando o Projeto

```bash
# 1. Sobe o banco de dados
docker-compose up -d

# 2. Inicia a aplicação em modo desenvolvimento
npm run start:dev
```

---

## 16. Testando com cURL

### Criar produto
```bash
curl -X POST http://localhost:3000/produtos \
  -H "Content-Type: application/json" \
  -d '{"nome": "Notebook", "descricao": "Notebook gamer", "preco": 4999.99, "estoque": 10}'
```

### Listar todos
```bash
curl http://localhost:3000/produtos
```

### Buscar por ID
```bash
curl http://localhost:3000/produtos/1
```

### Atualizar
```bash
curl -X PUT http://localhost:3000/produtos/1 \
  -H "Content-Type: application/json" \
  -d '{"preco": 4599.99, "estoque": 8}'
```

### Deletar
```bash
curl -X DELETE http://localhost:3000/produtos/1
```

---

## 17. Resumo das Rotas

| Método | Rota            | Descrição              |
|--------|-----------------|------------------------|
| POST   | `/produtos`     | Cria um produto        |
| GET    | `/produtos`     | Lista todos            |
| GET    | `/produtos/:id` | Busca um por ID        |
| PUT    | `/produtos/:id` | Atualiza um produto    |
| DELETE | `/produtos/:id` | Remove um produto      |

---

## Conceitos Aprendidos

- **Module** → organiza o contexto de cada funcionalidade
- **Controller** → recebe as requisições HTTP e delega ao Service
- **Service** → contém a lógica de negócio
- **Entity** → mapeia a tabela do banco com TypeORM
- **DTO** → valida e tipifica os dados de entrada
- **Repository** → abstração do TypeORM para acessar o banco
- **ValidationPipe** → valida automaticamente os DTOs
- **Swagger / OpenAPI** → documentação interativa gerada automaticamente com `@nestjs/swagger`
- **Docker Compose** → sobe o banco de dados isolado em container

---

> Desenvolvido com fins didáticos 🎓 — NestJS + TypeORM + MySQL + Docker
docker-compose down -v
docker compose up -d --build


 docker stop $(docker ps -q) 



