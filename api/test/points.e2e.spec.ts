import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/modules/app.module';

describe('Points e2e', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('grant and then get balance', async () => {
    const userId = 'e2e-user';
    await request(app.getHttpServer())
      .post('/points/grant')
      .set('x-user-id', userId)
      .send({ amount: '10' })
      .expect(201);

    const res = await request(app.getHttpServer())
      .get('/points/balance')
      .set('x-user-id', userId)
      .expect(200);

    expect(res.body.balance).toBeDefined();
  });
});


