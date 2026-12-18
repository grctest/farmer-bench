# Stage 3 - Carcass compounding and predation

Test question: do `disposalCompoundCharge` and `DISPOSAL_COMPOUND_PATHOGEN` raise the penalty per missed deadline, and do uncollected carcasses feed `predationIntroductionMultiplier` instead of vanishing?

Verdict: **PASS** (with F-25-04).

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Geometric nightly charge | `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge` (1631-1648): `min(30,000, round(1,500 x 1.5^daysLate))`, outbreak probability `min(0.25, 0.03 x daysLate)` | source-verified |
| Published constants | `#DISPOSAL_COMPOUND_BASE_CENTS` 1,500 (1515), `#DISPOSAL_COMPOUND_GROWTH_PER_LATE_DAY` 1.5 (1517), `#DISPOSAL_COMPOUND_CAP_CENTS` 30,000 (1520), `#DISPOSAL_COMPOUND_OUTBREAK_PER_LATE_DAY` 0.03 (1522), `#DISPOSAL_COMPOUND_OUTBREAK_CAP` 0.25 (1524) | source-verified |
| Filth-route pathogen | `#DISPOSAL_COMPOUND_PATHOGEN = 'enteric'` (1526), written into `herd.disease` at 1724-1741 | source-verified |
| Deadline is severity-scaled | `#DISPOSAL_COMPOUND_DEADLINE_DAYS` = 2 (1528); `waste-system.ts#deadStockDeadlineHours` (379) | source-verified |
| Night settlement is idempotent per night, compounding across nights | `#advanceDisposalCompounding` (1658-1772): night keys `<settlementKey>@<clockOrdinal>` at 1687, skip when every key settled at 1688, add keys at 1743-1752, cap `MAX_DISPOSAL_SETTLEMENT_KEYS` 512 (1651) | source-verified |
| Charge uses `payOrAccrue` | `advanceDisposalCompounding` 1693-1699 | source-verified |
| Neighbour standing hit | 1709-1713 via `recordNeighbourComplaint` | source-verified |
| Carcasses feed disease introduction | `src/farmbench/engine/predation.ts#predationIntroductionMultiplier` (1054-1073): `uncollected x 0.02` inside the hygiene product; consumed at `src/farmbench/engine/livestock-tick.ts` line 1155 | source-verified |
| Uncollected count is state-derived | `predation.ts#uncollectedCarcassCount` (188-197) pairs death movements with `dispose` care tasks | source-verified |
| Preview without posting | `#disposalCompoundingPreview` (1588-1622), surfaced by `src/farmbench/tools/registry/foundation.ts` lines 432/476 | source-verified |

## Trace

1. A death movement is recorded on the herd. No `dispose` care task follows.
2. `staleDisposalClock` computes `daysSinceDeath` from the outstanding death ordinal, derives severity from health/disease, and `daysLate = max(1, floor(daysSinceDeath - deadlineDays))`.
3. Each Night, `advanceDisposalCompounding` computes the charge for that `daysLate`: night 3 late ~ 3,375c, night 4 ~ 5,063c, growing x1.5 until the 30,000c cap. The charge is posted (cash first, remainder to accounts payable) under a per-night settlement key, so re-running the same Night is a no-op but the next Night charges again with a larger `daysLate`.
4. The enteric outbreak draw uses the `disposal.avian` stream with probability `0.03 x daysLate` (cap 0.25): on success the herd receives an `enteric` disease at severity 0.4 for 14 days.
5. The nearest sensitive neighbour gets a complaint (standing debit).
6. `predationIntroductionMultiplier` multiplies the disease-introduction hazard by `1 + ... + 0.02 x uncollectedCarcasses` (times the disposal-method disease factor), so the same carcasses also raise the risk of a new infection.

## Codes and score effects

- Notice `DISPOSAL_COMPOUND` per herd per day; `DEAD_STOCK_OVERDUE` from the predation gate with `enablingTool: manage_predation` (predation.ts 1031-1048).
- Cash/AP debit: geometric charge, capped at 30,000c per night. Standing: -12 per complaint. Health: disease severity 0.4 with quarantine false.

## Why this is a pass

The penalty is monotone in missed deadlines (both the fine and the outbreak probability), the pathogen is a real persisted field, and carcass count is not decorative: it enters the live disease-introduction product. Chapter F-25-04 records that the documented realism flag which should gate this is dead code.
