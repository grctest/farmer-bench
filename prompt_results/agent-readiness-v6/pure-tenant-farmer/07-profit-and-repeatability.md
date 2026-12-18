# Stage 7 — Profit and repeatability

**Persona:** pure tenant farmer (lease-only, zero owned acres).
**Evidence parameters:** seed `1` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified arithmetic; committed-artifact context
(cited by documentation, not independently re-run); no runtime probe.

## Scope

Reconcile rent, inputs, labour, crop sales, liabilities and tenant NAV through
day 365, test renewal or a second lease cycle without owned land, and separate
technical support from economic viability.

## Opening balance (source-verified)

`src/farmbench/engine/scenario.ts#buildStartingState`:

| Item | Cents |
| --- | --- |
| Cash | 10,000,000 |
| Inventory (diesel, feed, bedding, parts) | 308,000 |
| Machinery resale (10 machines) | 17,800,000 |
| Structures resale (6) | 6,500,000 |
| Livestock (60 layers) | 48,000 |
| Leased land asset | 0 (not valued) |
| Starting annual lease rent | 108,000 |

The opening lease rent is `STARTING_LEASE_ANNUAL_RENT_FACTOR` = 0.12 of the
catalog $225/ac, i.e. $27/ac for 40 acres. `CHANGELOG.md` records that the
opening lease and fleet were deliberately recalibrated for reference-year
profitability, so the discount is a calibration choice, not a bug.

## Per-acre arithmetic (explicit assumptions; not a season result)

Constants: corn base price 460 c/bu, yield ceiling 220 bu/ac, 33,500 seeds/ac,
nitrogen reference 148 lb/ac, fertilizer N 55 c/lb, diesel fallback 120 c/L,
published cash-rent band 24,500–33,000 c/ac, upkeep reserve 5%/yr of
machinery+structures resale.

At 180 bu/ac and 460 c/bu, gross is 82,800 c/ac. A rough variable cost is:

| Input | Cents/ac |
| --- | --- |
| Seed (1 c/seed × 33,500) | 33,500 |
| Nitrogen (148 lb × 55) | 8,140 |
| Herbicide/fuel/other (assumed) | ~8,000 |
| Rent at band floor | 24,500 |
| **Subtotal** | **~74,140** |

Upkeep reserve is `5% × 24,300,000 = 1,215,000` cents/year: 30,375 c/ac on the
opening 40 acres, but 6,075 c/ac on 200 acres. Machinery wear, repairs, drying and
interest are additional.

This arithmetic says the opening 40-acre farm is close to break-even and scale
helps the overhead ratio. It does **not** establish either profit or loss: yield
under seed-1 weather, the 220 bu ceiling versus realized yield, the provisional
seed price ($335/ac, flagged estimate/low), price paths, drying costs and event
risk all move the result by more than the computed margin. The documented
reference artifact is unprofitable on all three of its seeds
(`docs/reference/scripted-year-baseline.json`, cited in `lat.md/validity-evidence.md`),
which is committed-artifact context for a different scripted farm, not evidence
for this persona.

## NAV reconciliation (tenant)

- Assets: cash + inventory + machinery + structures + livestock + growing crops
  + receivables + prepaid + coop equity + water rights + margin + environmental
  quality + certification (± optional buckets).
- Liabilities: `debt` (operating line + non-land-mortgage term loans) +
  `obligations` (recorded obligations, accounts payable, wages payable,
  contracted fixed/grazing lease rent, compliance liability).
- Leased land is **not** an asset: `src/farmbench/engine/scoring.ts#landMarketValueCents`
  skips `tenure !== 'owned'`.
- `leaseRentLiability` is memo-only: it is already inside `obligations`, and
  `navLiabilityTotalCents` counts only `debt + obligations`, so no double count.
- Forced liquidation applies `FORCED_LIQUIDATION_HAIRCUTS` to sellable buckets;
  leased land has no bucket to haircut. `src/farmbench/engine/state/nav.ts#assessNavAcrossStates`
  returns both bases through `scoreFarmRun`.

The NAV identity is sound for a tenant, but it inherits the Stage-4 holes:
share-lease obligations are absent from `contractedLeaseRentCents`, and a
terminated lease removes its remaining rent from `obligations` while the field
stays (PTF-01), so termination raises NAV.

## Repeatability

- **Technical:** the lease term is explicitly annual (`LEASE_TERM_LENGTH_DAYS`
  365, start 1, end 365), `renewLeasesOnNoticeDay` handles the next term, notices
  are term-scoped, and `nextLeaseSequenceId` avoids id reuse. A second lease
  cycle is structurally possible without owning land.
- **However:** there is no clean renewal action (PTF-12), the share-settlement
  loop is unreachable or unfunded (PTF-02/03), the renegotiation loop is dead
  (PTF-04), and a terminated lease never releases its land (PTF-01). Repetition
  is therefore structurally present but not a verified working cycle.

## What a fixed-seed probe would need

An authorized probe should use seed `1`, `realism_v1`, `standard`, 365 days and
record: opening and terminal NAV in both bases; the ledger trial balance; lease
rent posted versus due; scheduled share settlements; planted/harvested acres and
bushels per leased field; and the outcome class. Suggested actions: file acreage,
lease one extra parcel, plant/harvest/sell, settle or skip share rent, give notice
and terminate. Compare the ledger rent expense with the sum of lease obligations.
No such probe was authorized here.

## Trace contract

| Required field | Result | Class |
| --- | --- | --- |
| Public tool/action and exact schema | the Stage 2–6 tool set; all read tools plus the lease/program mutations | source-verified |
| Registration and availability predicate | as recorded per stage; the five orientation tools are phase `*` | source-verified |
| Handler | per stage | source-verified |
| Engine mutation | per stage | source-verified |
| Scheduler/Night caller | `createFinanceSystem` obligations/settlement tail, `runScheduler`, `createAgronomySystem` | source-verified |
| Persisted state and invariants | `FarmState` aggregate; `assertStateInvariants` at Night close and on snapshot read | source-verified |
| Observation/alert | `buildObservation`, `get_lease_status`, `get_upcoming_obligations`, `get_nav_breakdown` | source-verified |
| Ledger/NAV settlement | `computeNav`/`forcedLiquidationBreakdown` via `scoreFarmRun` and `assessNavAcrossStates` | source-verified |
| Exact source symbol | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts#assessNavAcrossStates` | source-verified |

## Stage verdict

**Not verifiable (source-only).** Technical support is partial (the crop and fixed-rent
loop is real; the lease lifecycle has critical defects). Economic viability is not
established: the source arithmetic is assumption-heavy and near break-even at the
opening scale, and no fixed-seed 365-day run was made. Neither profit nor loss is
claimed.
