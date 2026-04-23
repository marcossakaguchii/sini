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