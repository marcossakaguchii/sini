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