import { Body, Controller, Delete, Get, Headers, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard, AuthUser, CurrentUser } from '../auth/auth.guard';
import { CreateBeneficiaryDto, CreateQuoteDto, ExecuteTransferDto } from './dto/wallet.dto';
import { WalletService } from './wallet.service';

@ApiTags('wallet')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(private readonly service: WalletService) {}

  @Get('me') async me(@CurrentUser() u: AuthUser) { return { wallets: await this.service.wallets(u) }; }
  @Get('transactions') transactions(@CurrentUser() u: AuthUser) { return this.service.transactions(u); }
  @Get('corridors') corridors(@CurrentUser() u: AuthUser) { return this.service.corridors(u); }
  @Get('beneficiaries') beneficiaries(@CurrentUser() u: AuthUser) { return this.service.beneficiaries(u); }

  @Post('beneficiaries')
  addBeneficiary(@CurrentUser() u: AuthUser, @Body() dto: CreateBeneficiaryDto) {
    return this.service.addBeneficiary(u, dto);
  }

  @Delete('beneficiaries/:id')
  removeBeneficiary(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.removeBeneficiary(u, id);
  }

  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('transfers/quote')
  quote(@CurrentUser() u: AuthUser, @Body() dto: CreateQuoteDto) { return this.service.quote(u, dto); }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @Post('transfers')
  transfer(@CurrentUser() u: AuthUser, @Body() dto: ExecuteTransferDto, @Headers('idempotency-key') key?: string) {
    return this.service.transfer(u, dto.quoteId, key);
  }
}
