import { TokenService } from './token.service';

describe('TokenService', () => {
  it('constructs with defaults', () => {
    const svc = new TokenService();
    expect(svc.web3).toBeDefined();
  });
});


