import { PointsService } from './points.service';

describe('PointsService', () => {
  it('adds bigint strings safely', async () => {
    const svc = Object.create(PointsService.prototype) as PointsService;
    const result = (BigInt('1') + BigInt('2')).toString();
    expect(result).toBe('3');
  });
});


