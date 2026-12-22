import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../auth/auth.guard';
import { unwrap } from '../common/db-error';
import { SupabaseService } from '../supabase/supabase.module';
import { CreateBeneficiaryDto, CreateQuoteDto } from './dto/wallet.dto';

const BENEFICIARY = 'id, full_name, country_code, currency_code, account_reference, is_favorite, payout_method';
const TRANSACTION = 'id, reference, type, amount, fee_amount, currency_code, status, is_simulated, beneficiary_id, created_at';

@Injectable()
export class WalletService {
  constructor(private readonly supabase: SupabaseService) {}

  // Lectures : jeton du client (RLS). Le filtre user_id est une seconde barrière.
  async wallets(user: AuthUser) {
    return unwrap(await this.supabase.asUser(user.token).from('wallets')
      .select('id, currency_code, status, wallet_balances(balance)')
      .eq('user_id', user.id).order('currency_code'));
  }

  async transactions(user: AuthUser) {
    return unwrap(await this.supabase.asUser(user.token).from('transactions')
      .select(TRANSACTION).eq('user_id', user.id)
      .order('created_at', { ascending: false }).limit(50));
  }

  async beneficiaries(user: AuthUser) {
    return unwrap(await this.supabase.asUser(user.token).from('beneficiaries')
      .select(BENEFICIARY).eq('user_id', user.id).is('deleted_at', null).order('full_name'));
  }

  async corridors(user: AuthUser) {
    return unwrap(await this.supabase.asUser(user.token).from('transfer_corridors')
      .select('id, source_country, destination_country, source_currency, destination_currency, min_amount, max_amount')
      .eq('status', 'active'));
  }

  // Écritures : service-role, propriétaire toujours issu du jeton, jamais du corps.
  async addBeneficiary(user: AuthUser, dto: CreateBeneficiaryDto) {
    return unwrap(await this.supabase.admin.from('beneficiaries').insert({
      user_id: user.id,
      full_name: dto.fullName.trim(),
      country_code: dto.countryCode,
      currency_code: dto.currencyCode,
      account_reference: dto.accountReference ?? null,
      payout_method: dto.payoutMethod ?? 'bank',
    }).select(BENEFICIARY).single());
  }

  async removeBeneficiary(user: AuthUser, id: string) {
    const rows = unwrap(await this.supabase.admin.from('beneficiaries')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id).eq('user_id', user.id).is('deleted_at', null).select('id'));
    if (!rows?.length) throw new NotFoundException('Bénéficiaire introuvable');
    return { deleted: true };
  }

  async quote(user: AuthUser, dto: CreateQuoteDto) {
    return unwrap(await this.supabase.admin.rpc('create_transfer_quote', {
      p_user_id: user.id, p_beneficiary_id: dto.beneficiaryId,
      p_corridor_id: dto.corridorId, p_amount: dto.amount,
    }));
  }

  async transfer(user: AuthUser, quoteId: string, key?: string) {
    if (!key || key.length < 8 || key.length > 128) {
      throw new BadRequestException('En-tête Idempotency-Key requis (8 à 128 caractères)');
    }
    return unwrap(await this.supabase.admin.rpc('execute_simulated_transfer', {
      p_user_id: user.id, p_quote_id: quoteId, p_idempotency_key: key,
    }));
  }
}
