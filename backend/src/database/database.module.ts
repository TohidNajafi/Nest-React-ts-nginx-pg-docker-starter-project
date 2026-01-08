import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const db = config.get('db') as {
          host: string;
          port: number;
          name: string;
          user: string;
          password: string;
          ssl: boolean;
        };

        return {
          type: 'postgres' as const,
          host: db.host,
          port: db.port,
          username: db.user,
          password: db.password,
          database: db.name,

          autoLoadEntities: true, // feature modules register entities via forFeature()
          synchronize: false,     // production: always false
          logging: config.get('nodeEnv') === 'development',

          ssl: db.ssl
            ? {
                rejectUnauthorized: false,
              }
            : false,
        };
      },
      // optional: expose DataSource if you want to use it somewhere
      dataSourceFactory: async (options) => {
        const dataSource = new DataSource(options!);
        return dataSource.initialize();
      },
    }),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
