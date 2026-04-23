import { PartialType } from '@nestjs/mapped-types';
import { CriarProdutoDto } from './criar-produto.dto';

// PartialType torna todos os campos opcionais (perfeito para PATCH)
export class AtualizarProdutoDto extends PartialType(CriarProdutoDto) {}