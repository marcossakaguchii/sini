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