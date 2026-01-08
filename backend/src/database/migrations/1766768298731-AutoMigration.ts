import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1766768298731 implements MigrationInterface {
    name = 'AutoMigration1766768298731'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."users_status_enum" AS ENUM('ACTIVE', 'DISABLED')
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."users_role_enum" AS ENUM('OWNER', 'ADMIN', 'USER')
        `);
        await queryRunner.query(`
            CREATE TABLE "users" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "name" character varying(120) NOT NULL,
                "email" character varying(190) NOT NULL,
                "passwordHash" character varying(255) NOT NULL,
                "status" "public"."users_status_enum" NOT NULL DEFAULT 'ACTIVE',
                "passwordVersion" integer NOT NULL DEFAULT '0',
                "role" "public"."users_role_enum" NOT NULL DEFAULT 'USER',
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP,
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "users_email_unique" ON "users" ("email")
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."sessions_status_enum" AS ENUM('ACTIVE', 'REVOKED')
        `);
        await queryRunner.query(`
            CREATE TABLE "sessions" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "userId" uuid NOT NULL,
                "refreshTokenHash" character varying(255) NOT NULL,
                "rotationCounter" integer NOT NULL DEFAULT '0',
                "status" "public"."sessions_status_enum" NOT NULL DEFAULT 'ACTIVE',
                "refreshExpiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
                "userAgent" character varying(255),
                "ip" character varying(64),
                "deviceName" character varying(64),
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "revokedAt" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_57de40bc620f456c7311aa3a1e" ON "sessions" ("userId")
        `);
        await queryRunner.query(`
            ALTER TABLE "sessions"
            ADD CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "sessions" DROP CONSTRAINT "FK_57de40bc620f456c7311aa3a1e6"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_57de40bc620f456c7311aa3a1e"
        `);
        await queryRunner.query(`
            DROP TABLE "sessions"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."sessions_status_enum"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."users_email_unique"
        `);
        await queryRunner.query(`
            DROP TABLE "users"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."users_role_enum"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."users_status_enum"
        `);
    }

}
