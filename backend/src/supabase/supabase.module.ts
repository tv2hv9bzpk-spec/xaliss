import { Global, Injectable, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const options = { auth: { persistSession: false, autoRefreshToken: false } };

@Injectable()
export class SupabaseService {
  private readonly url: string;
  private readonly anonKey: string;
  /** Clé service-role : réservée aux RPC protégées et à l'écriture des bénéficiaires. */
  readonly admin: SupabaseClient;

  constructor(config: ConfigService) {
    this.url = config.getOrThrow<string>('SUPABASE_URL');
    this.anonKey = config.getOrThrow<string>('SUPABASE_ANON_KEY');
    this.admin = createClient(this.url, config.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY'), options);
  }

  /** Client agissant avec le jeton du client : la RLS s'applique. */
  asUser(token: string): SupabaseClient {
    return createClient(this.url, this.anonKey, {
      ...options,
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
  }
}

@Global()
@Module({ providers: [SupabaseService], exports: [SupabaseService] })
export class SupabaseModule {}
