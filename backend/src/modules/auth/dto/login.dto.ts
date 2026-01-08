import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail()
  @MaxLength(190)
  email!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(72)
  password!: string;

  // optional metadata from client
  @IsOptional()
  @IsString()
  @MaxLength(64)
  deviceName?: string;
}
