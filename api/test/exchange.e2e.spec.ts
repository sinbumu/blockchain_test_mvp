import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/modules/app.module';

describe('Exchange e2e', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('P2T uses on-chain exchange rate', async () => {
    const userId = 'e2e-user-ex';
    // grant 1000
    await request(app.getHttpServer())
      .post('/points/grant')
      .set('x-user-id', userId)
      .send({ amount: '1000' })
      .expect(201);

    // params
    const params = await request(app.getHttpServer()).get('/governance/params').expect(200);
    const rate = BigInt(params.body.exchangeRate);

    const res = await request(app.getHttpServer())
      .post('/exchange/points-to-token')
      .set('x-user-id', userId)
      .send({ points: '1000' })
      .expect(201);

    expect(BigInt(res.body.tokenMinted)).toEqual(1000n / rate);
  });
});


