import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

try {
  process.loadEnvFile();
} catch {
  // no .env file, rely on real environment variables
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  // In production CORS_ORIGIN holds the deployed client's address (several
  // can be comma-separated), so only our frontend can call the API from a
  // browser. Without it, e.g. in local development, every origin is allowed.
  const origins = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors(origins.length > 0 ? { origin: origins } : undefined);
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
