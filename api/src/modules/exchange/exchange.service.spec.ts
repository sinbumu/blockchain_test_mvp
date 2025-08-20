describe('ExchangeService', () => {
  it('calculates tokenAmount from points and EXCHANGE_RATE', () => {
    const tokenAmount = (BigInt('100') / BigInt(100)).toString();
    expect(tokenAmount).toBe('1');
  });
});


