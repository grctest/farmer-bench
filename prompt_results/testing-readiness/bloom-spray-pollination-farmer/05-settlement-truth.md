# 05 - Settlement truth

## Intent (docs)

- `lat.md/marketing-channels.md#Specialty contracts` and
  `lat.md/enterprise-economics.md#Chains and sale paths`: `settledLotPriceCents` makes the
  engine's graded quote the authoritative payable price; a lot's booked value is only a
  cost basis, the payable is the lower of booked value and quote, and a zero quote stays
  zero cash.
- `lat.md/livestock.md#Apiary#Pollination booking-fee fallback` and the shared apiary gates:
  contract settlement must be re-derivable from persisted kind and fee factor.

## Source truth

`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (lines 476-748):

- re-derives the grade from lot-carried truth (DON, germination, bruise, moisture) before
  pricing; caller grade labels cannot clear a persisted refusal;
- `qualityAdjustedPriceCents(marketPrice, grade)` applies the canonical grade haircut;
- a refused/unquoted crop returns `priceCentsPerUnit: 0` with a disposal handle;
- `basePriceCentsPerUnit`/`marketPriceCentsPerUnit` are engine values, and a `valueCents`
  lot basis can only cap the price (finished goods excepted by a state-derived
  `processed_*` id, never a caller mark);
- counterparty reputation and delivery-miss penalties are applied after the grade floor.

For honey, `src/farmbench/tools/livestock/registry-livestock-sales.ts` passes the catalog
base price as the market quote and `worstGrade([lot, hive-state])` as the grade, so the
premium cannot survive a breach/downgrade. The canonical grade table haircuts for the honey
labels (`A: 0`, `B: 0.1`, `C: 0.28`, `processing: 0.6`) are exactly complementary to the
apiary multipliers (0.9 / 0.72 / 0.4), so the harvest-side and sale-side prices agree.

Contract settlement truth (`src/farmbench/engine/bees.ts` lines 1783-1852):

- `settlementCents` for delivery = `round(fee * fulfilled * feeFactor)` and for booking =
  `round(fee * colonyIds.length * 0.25)`;
- `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage * settlementRiskFactor`;
- every cash leg is once-keyed by `pollinationSettlementOnceKey(contractId, yearIndex)`;
- the settled contract persists `fulfilledColonies`, `settlementCents`, `settlementKind`,
  `feeFactor`, `depositAppliedCents` and `pollinationDelivered`;
- `assertApiaryContracts` recomputes `settlementCents` from kind/fee factor/fulfilled
  colonies and rejects a mismatch.

## Assessment

Pass. No path was found where a caller price or a contract flag can lift the settled
payable above the engine quote, and the contract's persisted settlement is independently
recomputed by the invariant. The two bloom-evidence defects in `01-bloom-breach.md` can
change *which* factor is applied, but not bypass the recompute.
