import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsString, IsUUID, Length, Matches, Min } from 'class-validator';

export class CreateQuoteDto {
  @ApiProperty() @IsUUID() beneficiaryId!: string;
  @ApiProperty() @IsUUID() corridorId!: string;
  @ApiProperty({ example: 25.5 }) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) amount!: number;
}

export class ExecuteTransferDto {
  @ApiProperty() @IsUUID() quoteId!: string;
}

export class CreateBeneficiaryDto {
  @ApiProperty() @IsString() @Length(2, 120) fullName!: string;
  @ApiProperty({ example: 'SN' }) @Matches(/^[A-Z]{2}$/) countryCode!: string;
  @ApiProperty({ example: 'XOF' }) @IsIn(['EUR', 'USD', 'MAD', 'XOF']) currencyCode!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(3, 64) accountReference?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['orange_money', 'wave', 'bank']) payoutMethod?: string;
}
