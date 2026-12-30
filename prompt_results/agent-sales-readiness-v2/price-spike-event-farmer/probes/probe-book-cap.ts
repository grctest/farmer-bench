import { settledLotPriceCents } from '/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts';
const quote = settledLotPriceCents({
  cropId: 'corn',
  lotId: 'L-CORN-BOOK-460',
  quantity: 1000,
  grade: 'US No. 1',
  valueCents: 460 * 1000,
  marketPriceCentsPerUnit: 605,
  basePriceCentsPerUnit: 460,
  counterpartyScore: 50,
  hasStateSignedBuyer: true,
});
console.log(JSON.stringify(quote, null, 2));
