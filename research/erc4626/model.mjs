// Reference arithmetic for the public BTCMox ERC-4626 exercise.
// Input units are indivisible integers. Products can exceed Number.MAX_SAFE_INTEGER.
const fields = ['assets', 'shares', 'virtualAssets', 'virtualShares', 'withdraw', 'owned'];

export function calculate(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => !fields.includes(key))) {
    throw new TypeError('Expected the six BTCMox input fields');
  }

  const [assets, shares, virtualAssets, virtualShares, withdraw, owned] = fields.map(key => {
    const n = input[key];
    if (!Object.hasOwn(input, key) || !Number.isSafeInteger(n) || n < 0 || n > 1e12) {
      throw new RangeError(key + ' must be an integer between 0 and 1000000000000');
    }
    return BigInt(n);
  });

  if (withdraw > assets) throw new RangeError('Withdrawal exceeds actual assets');
  if (owned > shares) throw new RangeError('Owner balance exceeds issued shares');

  const adjustedAssets = assets + virtualAssets;
  const adjustedShares = shares + virtualShares;
  if (!adjustedAssets || !adjustedShares) {
    throw new RangeError('Both adjusted totals must be positive');
  }

  const numerator = withdraw * adjustedShares;
  const convertedShares = numerator / adjustedAssets;
  const withdrawShares = convertedShares + (numerator % adjustedAssets === 0n ? 0n : 1n);
  const redemption = owned * adjustedAssets / adjustedShares;

  return {
    withdrawShares,
    convertedShares,
    redeemAssets: redemption < assets ? redemption : assets,
    covered: owned >= withdrawShares
  };
}
