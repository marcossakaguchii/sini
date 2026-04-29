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