import { HttpException, InternalServerErrorException, Logger } from '@nestjs/common';

const STATUS: Record<string, number> = {
  P0001: 422, P0002: 404, '22023': 400, '23505': 409, '23514': 422, '42501': 403,
};
const logger = new Logger('Database');

/** Traduit une erreur PostgreSQL sans exposer les détails internes. */
export function unwrap<T>(result: { data: T; error: { code?: string; message: string } | null }): T {
  const { data, error } = result;
  if (!error) return data;
  const status = STATUS[error.code ?? ''];
  logger.warn(`${error.code}: ${error.message}`);
  if (!status) throw new InternalServerErrorException('Erreur interne');
  // Seuls les messages métier (P0001, 22023) sont renvoyés tels quels.
  const safe = error.code === 'P0001' || error.code === '22023';
  throw new HttpException(safe ? error.message : 'Opération refusée', status);
}
