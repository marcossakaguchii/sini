// Define a "forma" dos dados que ficam dentro do token JWT
export interface JwtPayload {
  sub: number;   // ID do usuário (padrão RFC 7519)
  email: string;
}