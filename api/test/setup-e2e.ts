// Ensure BigInt serializes safely in JSON responses during e2e tests
// Matches runtime behavior configured in src/main.ts
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};


