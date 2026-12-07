# Stage 7 — NAV, decommission and resale

## Stage question

Do the energy structure, the decommission liability and the capacity factor reach `computeNav`/`computeDetailedNav` exactly once, and does a converted field remove its crop NAV without double counting?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | NAV via `get_nav_breakdown` / `get_observation`; decommission total in status. |
| Reachable | Pass | source-verified | Standard scoring path on every read. |
| Executed | Pass | source-verified | `computeNav` reads `state.structures` and `accounts_payable`. |
| Effective | Partial | source-verified | Structure basis is applied, but the advertised `navDeltaCents` does not match it. |
| Observable | Pass | source-verified | `structures` bucket and `obligations` are in the NAV breakdown. |
| Settled & durable | Pass | source-verified | NAV recomputed from persisted state each tick. |
| Repeatable | Pass | source-verified | Stateless computation. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Structure resale enters NAV | `src/farmbench/engine/scoring.ts#collectRawSums` lines 584-590; `assembleNav` line 682, 704 | source-verified | Uses `structureNavBasisCents` = `resaleValueCents` (lines 277-283). |
| Decommission payable reduces NAV | `#outstandingObligationsCents` lines 1274-1304 includes `accounts_payable`; total lines 700-722 subtracts obligations | source-verified | Confirmed. |
| Capacity factor is applied to settlement | `settleEnergyContracts` line 808 | source-verified | Yes for kWh, not for NAV basis. |
| Capacity factor is applied to NAV | not found | source-verified | **Gap:** NAV uses `structureWriteDownCents` from condition, not `energyCapacityFactor`. Documented as SO-02, remains Low. |
| Detail report reconciles | `#computeDetailedNav` lines 1647-1662 | source-verified | `...base` plus zone/lot/head lines; totals unchanged. |
| Reported `navDeltaCents` | `energyNavDeltaCentsPerAcre` lines 384-400 | source-verified | `resale + annualRevenue − capital − decommission`; includes one year of revenue as if it were an asset. |
| Disposal proceeds helper | `#diversifiedDisposalProceedsCents` lines 419-431 | source-verified | Prices resale × capacity factor. |

## Trace

`convertFieldToEnergy` → structure `{resaleValueCents: 0.6 × capital}` + `accounts_payable += 0.1 × capital` → Night `structuresWearNight` (every 30 days, −0.5 condition) and fire damage via `applyStructureConditionWrite` (recomputes resale, keeps full basis) → `computeNav` → `structureNavBasisCents` + `structureWriteDownCents` → structures bucket; `outstandingObligationsCents` → obligations; `total = cash + … + structures + … − obligations` → `computeDetailedNav` → `get_nav_breakdown` / observation.

## Source-verified specifics and gaps

- Net NAV effect of one 1-acre solar conversion at full condition: `−900,000 (cash) + 540,000 (structure) − 90,000 (payable) = −450,000¢`. The tool reports `navDeltaCents = −330,000¢` (`energyNavDeltaCentsPerAcre` × 1). The 120,000¢ difference is the annual revenue that the helper treats as an asset but `computeNav` never books (finding EN-SOL-05, Low; same class as documented SO-02).
- The converted field cannot carry a crop stand (stage 2), so growing-crop NAV for that field is already zero. A perennial/pond/enterprise field is the exception and can double count (EN-SOL-03).
- `retire_enterprise` target `energy` pays the decommission payable but posts **no resale proceeds**, although NAV carried 60% of capital as resale. The digester branch does post `diversifiedDisposalProceedsCents` (diversification.ts lines 800-819). This asymmetry means energy resale value is unrecoverable (finding EN-SOL-09, Medium).
