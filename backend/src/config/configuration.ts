import { env } from './env';

export default () => ({
  nodeEnv: env.nodeEnv,
  port: env.port,
  db: env.db,
  jwt: env.jwt,
  cors: env.cors,
});
