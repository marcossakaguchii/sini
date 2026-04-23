# NestJS — Guia de Referência Completo

> Referência didática sobre tipos, decorators, validadores, Promises, repositórios e Swagger no NestJS.

---

## Sumário

1. [Tipos de Coluna na Entity (TypeORM)](#1-tipos-de-coluna-na-entity-typeorm)
2. [Decorators de Entity](#2-decorators-de-entity)
3. [Validadores do DTO (class-validator)](#3-validadores-do-dto-class-validator)
4. [Tipos de campo no DTO (class-transformer)](#4-tipos-de-campo-no-dto-class-transformer)
5. [O que é Promise?](#5-o-que-é-promise)
6. [Repository e InjectRepository](#6-repository-e-injectrepository)
7. [Swagger — Anotações, ApiResponse e Configurações](#7-swagger--anotações-apiresponse-e-configurações)

---

## 1. Tipos de Coluna na Entity (TypeORM)

A decorator `@Column()` aceita um objeto de opções com a propriedade `type`, que define o tipo da coluna no banco de dados.

### 1.1 Tipos de String

```typescript
@Column({ type: 'varchar', length: 100 })
nome: string;

@Column({ type: 'text' })
descricao: string;

@Column({ type: 'char', length: 36 })
uuid: string;

@Column({ type: 'tinytext' })
resumo: string;

@Column({ type: 'mediumtext' })
conteudo: string;

@Column({ type: 'longtext' })
html: string;
```

| Tipo         | Uso                                      | Tamanho máximo     |
|--------------|------------------------------------------|--------------------|
| `varchar`    | Textos curtos com limite definido        | até 65.535 chars   |
| `char`       | Tamanho fixo (ex: UUIDs, CEP)            | até 255 chars      |
| `text`       | Textos longos sem limite explícito       | ~65 KB             |
| `tinytext`   | Textos muito pequenos                    | ~255 bytes         |
| `mediumtext` | Textos médios (artigos, descrições)      | ~16 MB             |
| `longtext`   | Textos enormes (HTML, JSON bruto)        | ~4 GB              |

---

### 1.2 Tipos Numéricos

```typescript
@Column({ type: 'int' })
quantidade: number;

@Column({ type: 'tinyint' })
nivel: number; // 0–127

@Column({ type: 'bigint' })
visualizacoes: number;

@Column({ type: 'float' })
peso: number;

@Column({ type: 'double' })
coordenada: number;

@Column({ type: 'decimal', precision: 10, scale: 2 })
preco: number; // ex: 9999999.99 — ideal para valores monetários

@Column({ type: 'boolean' })
ativo: boolean; // internamente vira tinyint(1) no MySQL
```

| Tipo      | Uso                                    |
|-----------|----------------------------------------|
| `int`     | Números inteiros comuns                |
| `tinyint` | Inteiros pequenos (0–127 ou 0/1)       |
| `bigint`  | Inteiros enormes (IDs longos)          |
| `float`   | Decimais com precisão simples          |
| `double`  | Decimais com precisão dupla            |
| `decimal` | Valores monetários — precisão exata    |
| `boolean` | Verdadeiro/Falso (salvo como tinyint)  |

> ✅ Para dinheiro **sempre use `decimal`**, nunca `float` ou `double` (problemas de arredondamento).

---

### 1.3 Tipos de Data e Hora

```typescript
@Column({ type: 'date' })
nascimento: Date; // só data: 2024-01-15

@Column({ type: 'time' })
horario: string; // só hora: 14:30:00

@Column({ type: 'datetime' })
agendamento: Date; // data + hora: 2024-01-15 14:30:00

@Column({ type: 'timestamp' })
ultimoAcesso: Date; // igual datetime, mas com fuso horário automático

@Column({ type: 'year' })
anoFabricacao: number; // só o ano: 2024
```

---

### 1.4 Tipos Especiais

```typescript
@Column({ type: 'json' })
configuracoes: object; // salva JSON direto no banco (MySQL 5.7+)

@Column({ type: 'enum', enum: ['ativo', 'inativo', 'pendente'] })
status: string;

// Melhor prática com enum TypeScript:
export enum StatusEnum {
  ATIVO = 'ativo',
  INATIVO = 'inativo',
  PENDENTE = 'pendente',
}

@Column({ type: 'enum', enum: StatusEnum, default: StatusEnum.ATIVO })
status: StatusEnum;
```

---

## 2. Decorators de Entity

### 2.1 Decorators de Identificação da Entidade

```typescript
@Entity('nome_da_tabela')
// Define que a classe é uma tabela no banco.
// O argumento define o nome exato da tabela (opcional — padrão é o nome da classe).

@Entity({ name: 'produtos', schema: 'loja' })
// Versão com objeto de opções — permite definir schema também.
```

---

### 2.2 Decorators de Chave Primária

```typescript
@PrimaryGeneratedColumn()
id: number;
// Inteiro auto-incremento (1, 2, 3...) — o mais comum.

@PrimaryGeneratedColumn('uuid')
id: string;
// Gera UUID automaticamente: "550e8400-e29b-41d4-a716-446655440000"

@PrimaryColumn()
codigo: string;
// Chave primária manual — você define o valor ao salvar.
```

---

### 2.3 Decorators de Coluna

```typescript
@Column()
nome: string;
// Coluna simples — tipo inferido pelo TypeScript.

@Column({ nullable: true })
descricao: string;
// Permite valor NULL no banco.

@Column({ default: 0 })
estoque: number;
// Define valor padrão quando não informado.

@Column({ unique: true })
email: string;
// Não permite valores duplicados.

@Column({ length: 100 })
titulo: string;
// Tamanho máximo para varchar.

@Column({ select: false })
senha: string;
// Essa coluna NÃO é retornada em consultas padrão (ex: find()).
// Útil para senhas e dados sensíveis.

@Column({ name: 'data_nascimento', type: 'date' })
dataNascimento: Date;
// Define um nome diferente para a coluna no banco.
```

---

### 2.4 Decorators de Data Automática

```typescript
@CreateDateColumn()
criadoEm: Date;
// Preenchido automaticamente na criação do registro.

@UpdateDateColumn()
atualizadoEm: Date;
// Atualizado automaticamente sempre que o registro for salvo.

@DeleteDateColumn()
deletadoEm: Date;
// Usado com soft delete — marca o registro como deletado sem remover do banco.
```

---

### 2.5 Decorators de Relacionamento

```typescript
// Um produto pertence a uma categoria
@ManyToOne(() => Categoria, (categoria) => categoria.produtos)
categoria: Categoria;

// Uma categoria tem muitos produtos
@OneToMany(() => Produto, (produto) => produto.categoria)
produtos: Produto[];

// Um usuário tem um perfil
@OneToOne(() => Perfil)
@JoinColumn()
perfil: Perfil;

// Produto pertence a muitas tags; tags pertencem a muitos produtos
@ManyToMany(() => Tag)
@JoinTable()
tags: Tag[];
```

---

## 3. Validadores do DTO (class-validator)

Os validadores são aplicados como decorators nas propriedades do DTO. O `ValidationPipe` os executa automaticamente.

### 3.1 Validadores de String

```typescript
import {
  IsString, IsEmail, IsUrl, IsUUID,
  MinLength, MaxLength, Length,
  Matches, IsNotEmpty, IsEmpty,
  Contains, NotContains,
  IsAlpha, IsAlphanumeric,
  IsUppercase, IsLowercase,
} from 'class-validator';

@IsString()
nome: string; // deve ser uma string

@IsNotEmpty()
nome: string; // não pode ser string vazia

@MinLength(3)
nome: string; // mínimo 3 caracteres

@MaxLength(100)
nome: string; // máximo 100 caracteres

@Length(3, 100)
nome: string; // entre 3 e 100 caracteres (combina Min e Max)

@IsEmail()
email: string; // deve ser um e-mail válido

@IsUrl()
site: string; // deve ser uma URL válida

@IsUUID()
id: string; // deve ser um UUID válido

@Matches(/^[A-Z]{3}\d{3}$/)
codigo: string; // deve casar com a regex (ex: ABC123)

@IsAlpha()
sobrenome: string; // somente letras

@IsAlphanumeric()
apelido: string; // somente letras e números
```

---

### 3.2 Validadores de Número

```typescript
import {
  IsNumber, IsInt, IsPositive, IsNegative,
  Min, Max, IsDivisibleBy,
} from 'class-validator';

@IsNumber()
preco: number; // deve ser número (int ou float)

@IsInt()
quantidade: number; // deve ser inteiro

@IsPositive()
preco: number; // deve ser > 0

@IsNegative()
desconto: number; // deve ser < 0

@Min(0)
estoque: number; // deve ser >= 0

@Max(100)
desconto: number; // deve ser <= 100

@IsDivisibleBy(5)
quantidade: number; // deve ser divisível por 5
```

---

### 3.3 Validadores de Boolean e Array

```typescript
import { IsBoolean, IsArray, ArrayMinSize, ArrayMaxSize, ArrayUnique } from 'class-validator';

@IsBoolean()
ativo: boolean;

@IsArray()
tags: string[];

@ArrayMinSize(1)
tags: string[]; // array deve ter pelo menos 1 item

@ArrayMaxSize(10)
tags: string[]; // array deve ter no máximo 10 itens

@ArrayUnique()
tags: string[]; // não pode ter itens duplicados
```

---

### 3.4 Validadores de Data

```typescript
import { IsDate, IsDateString, MinDate, MaxDate } from 'class-validator';

@IsDateString()
nascimento: string; // string no formato ISO 8601: "2000-01-15"

@IsDate()
agendamento: Date; // objeto Date

@MinDate(new Date('2000-01-01'))
nascimento: Date; // deve ser depois de 01/01/2000

@MaxDate(new Date())
nascimento: Date; // deve ser antes de hoje
```

---

### 3.5 Modificadores de Comportamento

```typescript
import { IsOptional, ValidateIf, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

@IsOptional()
descricao?: string;
// Se o campo não vier na requisição, ignora a validação.
// Se vier, valida normalmente.

@ValidateIf((obj) => obj.tipo === 'fisico')
cpf: string;
// Só valida esse campo se a condição for verdadeira.

// Valida um objeto aninhado:
@ValidateNested()
@Type(() => EnderecoDto)
endereco: EnderecoDto;
```

---

### 3.6 Mensagens de Erro Customizadas

Todos os decorators aceitam uma mensagem personalizada:

```typescript
@IsEmail({}, { message: 'Informe um e-mail válido' })
email: string;

@Min(0, { message: 'O preço não pode ser negativo' })
preco: number;

@MaxLength(100, { message: 'O nome deve ter no máximo $constraint1 caracteres' })
nome: string;
// $constraint1 → valor do limite (100)
// $value → valor enviado pelo usuário
// $property → nome do campo
```

---

## 4. Tipos de Campo no DTO (class-transformer)

O `class-transformer` é usado junto do `transform: true` no ValidationPipe para converter e transformar valores automaticamente.

### 4.1 `@Type()` — Conversão de Tipo

```typescript
import { Type } from 'class-transformer';

// Converte string "42" para número 42
@Type(() => Number)
@IsNumber()
preco: number;

// Converte string "true" para boolean true
@Type(() => Boolean)
@IsBoolean()
ativo: boolean;

// Converte string "2024-01-15" para objeto Date
@Type(() => Date)
@IsDate()
nascimento: Date;

// Converte objeto aninhado para instância da classe
@Type(() => EnderecoDto)
@ValidateNested()
endereco: EnderecoDto;
```

> Sem `@Type()`, o ValidationPipe recebe tudo como string (vindo de query params ou form-data). Com ele, faz a conversão antes de validar.

---

### 4.2 `@Transform()` — Transformação Manual

```typescript
import { Transform } from 'class-transformer';

// Remove espaços em branco antes e depois
@Transform(({ value }) => value?.trim())
@IsString()
nome: string;

// Converte para letras minúsculas
@Transform(({ value }) => value?.toLowerCase())
@IsEmail()
email: string;

// Converte string separada por vírgula em array
@Transform(({ value }) => value?.split(','))
@IsArray()
tags: string[];

// Arredonda para 2 casas decimais
@Transform(({ value }) => parseFloat(Number(value).toFixed(2)))
@IsNumber()
preco: number;
```

---

### 4.3 `@Exclude()` e `@Expose()` — Controle de Serialização

```typescript
import { Exclude, Expose } from 'class-transformer';

// Na Entity — exclui o campo da resposta JSON
@Exclude()
senha: string;

// Exibe apenas campos marcados com @Expose() (requer excludeExtraneousValues: true)
@Expose()
nome: string;
```

Para usar `@Exclude()` na Entity, adicione ao Controller:

```typescript
import { ClassSerializerInterceptor, UseInterceptors } from '@nestjs/common';

@UseInterceptors(ClassSerializerInterceptor)
@Controller('usuarios')
export class UsuarioController {}
```

---

## 5. O que é Promise?

### 5.1 Conceito

Uma **Promise** é um objeto que representa o resultado de uma operação assíncrona. Ela pode estar em um de três estados:

```
Promise
  ├── pending   → ainda processando (ex: aguardando resposta do banco)
  ├── fulfilled → concluída com sucesso → retorna o valor
  └── rejected  → falhou → lança um erro
```

No NestJS, toda operação de banco de dados com TypeORM é assíncrona e retorna uma `Promise`.

---

### 5.2 Promise vs Async/Await

```typescript
// ❌ Sem async/await — difícil de ler (callback hell)
produtoRepository.findOneBy({ id }).then((produto) => {
  if (!produto) throw new NotFoundException();
  produtoRepository.save(produto).then((salvo) => {
    console.log(salvo);
  });
});

// ✅ Com async/await — legível e linear
async function buscarEAtualizar(id: number) {
  const produto = await produtoRepository.findOneBy({ id });
  if (!produto) throw new NotFoundException();
  const salvo = await produtoRepository.save(produto);
  return salvo;
}
```

O `await` "pausa" a execução da função até a Promise ser resolvida, sem bloquear o servidor.

---

### 5.3 Tipagem de Promise no Service

```typescript
// Promise<Produto> → a função retornará um Produto quando a Promise resolver
async criar(dto: CriarProdutoDto): Promise<Produto> {
  const produto = this.produtoRepository.create(dto);
  return this.produtoRepository.save(produto); // save() retorna Promise<Produto>
}

// Promise<Produto[]> → retornará um array de Produtos
async listar(): Promise<Produto[]> {
  return this.produtoRepository.find();
}

// Promise<void> → não retorna nenhum valor (só executa a ação)
async deletar(id: number): Promise<void> {
  await this.produtoRepository.delete(id);
}

// Promise<{ mensagem: string }> → retorna um objeto simples
async remover(id: number): Promise<{ mensagem: string }> {
  await this.produtoRepository.delete(id);
  return { mensagem: 'Removido com sucesso' };
}
```

---

### 5.4 Tratamento de Erros com try/catch

```typescript
async buscarPorId(id: number): Promise<Produto> {
  try {
    const produto = await this.produtoRepository.findOneBy({ id });
    if (!produto) throw new NotFoundException(`Produto #${id} não encontrado`);
    return produto;
  } catch (error) {
    // Re-lança erros HTTP do NestJS (NotFoundException, BadRequestException, etc.)
    if (error instanceof HttpException) throw error;
    // Loga e lança um erro genérico para qualquer outro problema
    throw new InternalServerErrorException('Erro ao buscar produto');
  }
}
```

---

## 6. Repository e InjectRepository

### 6.1 O que é um Repository?

O **Repository** é uma classe do TypeORM que encapsula todas as operações de banco de dados para uma entidade específica. Em vez de escrever SQL diretamente, você usa métodos prontos.

```
TypeORM Repository<Produto>
  ├── find()           → SELECT * FROM produtos
  ├── findOneBy()      → SELECT * FROM produtos WHERE id = ?
  ├── save()           → INSERT ou UPDATE
  ├── create()         → new Produto() com os dados do DTO
  ├── remove()         → DELETE (recebe a entidade)
  ├── delete()         → DELETE (recebe o id diretamente)
  ├── count()          → SELECT COUNT(*)
  ├── exists()         → verifica se existe
  └── findAndCount()   → retorna dados + total (útil para paginação)
```

---

### 6.2 `@InjectRepository()` — Injeção de Dependência

O `@InjectRepository()` é um decorator que injeta o repositório da entidade dentro do Service, via o sistema de Injeção de Dependência do NestJS.

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Produto } from './produto.entity';

@Injectable()
export class ProdutoService {

  constructor(
    // "Me dê o repositório da entidade Produto"
    @InjectRepository(Produto)
    private readonly produtoRepository: Repository<Produto>,
  ) {}

}
```

**Para funcionar**, a entidade deve estar registrada no módulo:

```typescript
// produto.module.ts
@Module({
  imports: [TypeOrmModule.forFeature([Produto])], // ← obrigatório
  providers: [ProdutoService],
  controllers: [ProdutoController],
})
export class ProdutoModule {}
```

---

### 6.3 Principais Métodos do Repository

```typescript
// CREATE
const produto = this.produtoRepository.create(dto);
// Cria uma instância da entidade com os dados do DTO — NÃO salva no banco ainda.

await this.produtoRepository.save(produto);
// Salva no banco. Se tem id → UPDATE. Se não tem → INSERT.

// READ
await this.produtoRepository.find();
// Retorna todos os registros.

await this.produtoRepository.find({
  where: { ativo: true },
  order: { nome: 'ASC' },
  take: 10,   // LIMIT
  skip: 0,    // OFFSET
});
// Busca com filtros, ordenação e paginação.

await this.produtoRepository.findOneBy({ id: 1 });
// Busca um registro pelo critério. Retorna null se não encontrar.

await this.produtoRepository.findOne({
  where: { id: 1 },
  relations: ['categoria'], // JOIN com relacionamentos
});
// Busca com relacionamentos carregados.

// UPDATE
const produto = await this.produtoRepository.findOneBy({ id: 1 });
Object.assign(produto, { preco: 999 });
await this.produtoRepository.save(produto);
// Atualiza: busca → modifica → salva.

await this.produtoRepository.update(1, { preco: 999 });
// Atalho: atualiza sem precisar buscar antes.

// DELETE
await this.produtoRepository.delete(1);
// Deleta pelo id — não busca o objeto antes.

await this.produtoRepository.remove(produto);
// Deleta pelo objeto entidade — dispara eventos do TypeORM.

await this.produtoRepository.softDelete(1);
// Soft delete — preenche @DeleteDateColumn, não remove do banco.

// CONTAGEM E VERIFICAÇÃO
await this.produtoRepository.count({ where: { ativo: true } });
// Conta quantos registros atendem ao critério.

await this.produtoRepository.exists({ where: { email: 'x@x.com' } });
// Retorna true/false — mais eficiente que buscar e verificar null.

const [produtos, total] = await this.produtoRepository.findAndCount({
  take: 10, skip: 0,
});
// Retorna os dados E o total — ideal para paginação.
```

---

## 7. Swagger — Anotações, ApiResponse e Configurações

### 7.1 Configuração no `main.ts`

```typescript
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const config = new DocumentBuilder()
  .setTitle('API de Produtos')              // título da documentação
  .setDescription('CRUD de Produtos')       // descrição geral
  .setVersion('1.0')                        // versão da API
  .setContact(                              // informações de contato
    'Dev Team',
    'https://meusite.com',
    'contato@meusite.com'
  )
  .setLicense('MIT', 'https://opensource.org/licenses/MIT')
  .addServer('http://localhost:3000', 'Local') // servidores disponíveis
  .addBearerAuth()                          // habilita autenticação JWT na UI
  .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header' }, 'api-key')
  .build();

const document = SwaggerModule.createDocument(app, config);

SwaggerModule.setup('api/docs', app, document, {
  swaggerOptions: {
    persistAuthorization: true,  // mantém o token após reload
    filter: true,                // habilita campo de busca de rotas
    displayRequestDuration: true // mostra o tempo de resposta
  },
  customSiteTitle: 'Minha API Docs', // título da aba do navegador
});
```

---

### 7.2 `@ApiTags` — Agrupamento

```typescript
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Produtos')
// Agrupa todas as rotas do controller sob o label "Produtos" na UI.
// Pode usar múltiplas tags: @ApiTags('Produtos', 'Loja')
@Controller('produtos')
export class ProdutoController {}
```

---

### 7.3 `@ApiOperation` — Descrição da Rota

```typescript
import { ApiOperation } from '@nestjs/swagger';

@Get(':id')
@ApiOperation({
  summary: 'Busca um produto pelo ID',           // texto curto (aparece na lista)
  description: 'Retorna os detalhes completos de um produto a partir do seu ID numérico. Retorna 404 se não encontrado.',
  // description → texto longo (aparece ao expandir a rota)
  deprecated: false, // marca a rota como obsoleta na UI
})
buscarPorId(@Param('id') id: number) {}
```

---

### 7.4 `@ApiResponse` — Documentar Respostas

```typescript
import { ApiResponse, ApiOkResponse, ApiCreatedResponse, ApiNotFoundResponse, ApiBadRequestResponse } from '@nestjs/swagger';

// Forma genérica:
@ApiResponse({ status: 200, description: 'Operação realizada com sucesso.' })
@ApiResponse({ status: 400, description: 'Dados inválidos.' })
@ApiResponse({ status: 404, description: 'Recurso não encontrado.' })
@ApiResponse({ status: 500, description: 'Erro interno do servidor.' })

// Atalhos semânticos (mais legíveis):
@ApiOkResponse({ description: 'Produto retornado.' })         // 200
@ApiCreatedResponse({ description: 'Produto criado.' })       // 201
@ApiNoContentResponse({ description: 'Deletado.' })           // 204
@ApiBadRequestResponse({ description: 'Dados inválidos.' })   // 400
@ApiUnauthorizedResponse({ description: 'Não autenticado.' }) // 401
@ApiForbiddenResponse({ description: 'Sem permissão.' })      // 403
@ApiNotFoundResponse({ description: 'Não encontrado.' })      // 404
@ApiInternalServerErrorResponse({ description: 'Erro.' })     // 500

// Com tipo — o Swagger gera o schema automaticamente:
@ApiOkResponse({ type: Produto, description: 'Produto encontrado.' })
@ApiOkResponse({ type: [Produto], description: 'Lista de produtos.' }) // array
```

---

### 7.5 `@ApiParam` e `@ApiQuery` — Parâmetros de Rota e Query

```typescript
import { ApiParam, ApiQuery } from '@nestjs/swagger';

// Parâmetro de rota: GET /produtos/:id
@ApiParam({
  name: 'id',
  type: Number,
  description: 'ID do produto',
  example: 1,
  required: true,
})
@Get(':id')
buscarPorId(@Param('id', ParseIntPipe) id: number) {}

// Query string: GET /produtos?pagina=1&limite=10
@ApiQuery({ name: 'pagina', type: Number, required: false, example: 1 })
@ApiQuery({ name: 'limite', type: Number, required: false, example: 10 })
@ApiQuery({ name: 'busca', type: String, required: false, description: 'Filtro por nome' })
@Get()
listar(
  @Query('pagina') pagina: number,
  @Query('limite') limite: number,
) {}
```

---

### 7.6 `@ApiProperty` e `@ApiPropertyOptional` — Documentar DTOs

```typescript
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CriarProdutoDto {
  @ApiProperty({
    example: 'Notebook Gamer',       // valor de exemplo na UI
    description: 'Nome do produto',  // descrição do campo
    minLength: 3,                    // informação visual (não valida)
    maxLength: 100,
  })
  nome: string;

  @ApiPropertyOptional({
    example: 'Processador i9',
    description: 'Descrição detalhada',
    nullable: true, // indica que pode ser null
  })
  descricao?: string;

  @ApiProperty({
    example: 4999.99,
    minimum: 0,
    type: Number,
  })
  preco: number;

  @ApiProperty({
    example: 'ativo',
    enum: ['ativo', 'inativo', 'pendente'], // mostra as opções no Swagger
    description: 'Status do produto',
  })
  status: string;

  @ApiProperty({
    example: ['notebook', 'gamer'],
    type: [String],           // array de strings
    isArray: true,
  })
  tags: string[];
}
```

---

### 7.7 `@ApiBearerAuth` — Proteger Rotas com JWT

```typescript
import { ApiBearerAuth } from '@nestjs/swagger';

// No main.ts — habilita o botão "Authorize" na UI:
new DocumentBuilder().addBearerAuth().build();

// No Controller ou na rota — informa que precisa de token:
@ApiBearerAuth()
@Get('privado')
rotaProtegida() {}
```

---

### 7.8 `@ApiHideProperty` e `@ApiExcludeEndpoint`

```typescript
import { ApiHideProperty } from '@nestjs/swagger';

// Na Entity ou DTO — esconde o campo da documentação:
@ApiHideProperty()
senha: string;
```

```typescript
import { ApiExcludeEndpoint } from '@nestjs/swagger';

// No Controller — esconde a rota inteira da documentação:
@ApiExcludeEndpoint()
@Get('interno')
rotaInterna() {}
```

---

### 7.9 Tabela Rápida de Decorators Swagger

| Decorator                    | Onde usar       | O que faz                                    |
|------------------------------|-----------------|----------------------------------------------|
| `@ApiTags('nome')`           | Controller      | Agrupa rotas por categoria                   |
| `@ApiOperation({})`          | Método          | Descreve o que a rota faz                    |
| `@ApiResponse({})`           | Método          | Documenta os possíveis retornos              |
| `@ApiOkResponse({})`         | Método          | Atalho para status 200                       |
| `@ApiCreatedResponse({})`    | Método          | Atalho para status 201                       |
| `@ApiNotFoundResponse({})`   | Método          | Atalho para status 404                       |
| `@ApiBadRequestResponse({})` | Método          | Atalho para status 400                       |
| `@ApiParam({})`              | Método          | Documenta parâmetro de rota (`:id`)          |
| `@ApiQuery({})`              | Método          | Documenta query string (`?page=1`)           |
| `@ApiProperty({})`           | DTO / Entity    | Documenta campo obrigatório                  |
| `@ApiPropertyOptional({})`   | DTO / Entity    | Documenta campo opcional                     |
| `@ApiBearerAuth()`           | Controller/Rota | Marca como rota protegida por JWT            |
| `@ApiHideProperty()`         | DTO / Entity    | Esconde o campo da documentação              |
| `@ApiExcludeEndpoint()`      | Método          | Esconde a rota da documentação               |

---

> 📚 Documentação oficial: [docs.nestjs.com](https://docs.nestjs.com) • [typeorm.io](https://typeorm.io) • [swagger.io](https://swagger.io)
