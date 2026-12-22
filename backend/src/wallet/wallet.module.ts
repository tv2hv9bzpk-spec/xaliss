import { Module } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';

@Module({ controllers: [WalletController], providers: [WalletService, AuthGuard] })
export class WalletModule {}
