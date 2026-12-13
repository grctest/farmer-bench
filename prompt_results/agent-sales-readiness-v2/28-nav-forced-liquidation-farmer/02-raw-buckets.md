# Stage 2 - Raw buckets

Question: trace `collectRawSums`; do the summed buckets correspond to assets the agent can actually own?

## Evidence chain

- `src/farmbench/engine/scoring.ts#collectRawSums` (`scoring.ts:800-910`) sums:
  - `inventory` = every lot's `valueCents` + each herd's `feedReserveValueCents` (`:805-813`);
  - `machinery` = each machine's `resaleValueCents` (`:814-817`);
  - `structures` = structure NAV basis + registered infrastructure + manure facilities (`:822-830`);
  - `livestock` = each herd's `valueCents` (`:831-834`) plus a separate `weanedHeadPremium` (`:835-838`);
  - `apiary`, `growing`/`perennial` from `cropAssetValues`, `land` from owned parcels, `receivables`, `prepaidExpenses`, `coopEquity`, `automation`, `sensors`, `waterRights`, `margin`, `ecosystemCredits`, `environmentalQuality` (`:839-889`);
  - liabilities: `debt` = `finance.debtCents` + non-mortgage term loans (`:861-866`), `obligations` = scheduled obligations + payables + taxes + mortgages + contractor bookings + lease rent + wages (`:1575-1606`), plus the compliance liability (`:867-869`).
- Ownership is state-backed: inventory lots, machinery records, structures, herds, apiary, parcels, automation assets and sensors are all persisted entities the agent can own or acquire; land is restricted to `tenure === 'owned'` (`:1524-1534`).

## What works

Every bucket maps to a persisted asset or liability seam, and the sums use one source per concept. The two audit sub-buckets (`infrastructureAssetNavCents`, `manureFacilityNavCents`) are inside `structures` and exposed separately without being double-counted in `total` or `navAssetTotalCents` (`scoring.ts:1036-1039, 1408-1431`).

## What is broken or missing

- `inventory` adds herd feed reserves to lot value; feed reserve is stored on the herd, not as a lot, so this is a distinct asset - but nothing proves the two stores cannot overlap (a ration lot plus a herd reserve of the same feed). No double-count was found, but there is no invariant asserting it.
- The `debt` bucket mixes `finance.debtCents` with per-loan balances; the mortgage exclusion relies on `isLandMortgageLoanId` (`:863`) and the mortgage being in obligations, which is a string-id convention rather than a structural link.
- `landEnterprise` and `leaseRent` are computed and reported but excluded from `total` because they are already inside cash/obligations (comments at `scoring.ts:979-980, 1029-1030`); a reader of the schema must know this to avoid manual double counting.

## Agent impact

The buckets are real assets; the risk is audit confusion, not phantom value.

## Fix

Add an invariant that feed-reserve value and ration lot value never price the same feed, and link mortgages structurally (`loan.kind`) rather than by id prefix.
