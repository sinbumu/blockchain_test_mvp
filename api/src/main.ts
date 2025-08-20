import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './modules/app.module';
import { env } from './config/env.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // BigInt 응답 직렬화 안전장치
  app.use((req, res, next) => {
    const origJson = res.json.bind(res);
    res.json = (body: any) => {
      try {
        const safe = JSON.parse(
          JSON.stringify(body, (_: string, v: any) => (typeof v === 'bigint' ? v.toString() : v))
        );
        return origJson(safe);
      } catch (e) {
        return origJson(body);
      }
    };
    next();
  });
  app.enableCors({
    origin: [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ],
    credentials: true,
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(3000);
}

bootstrap();


