# Stage 3 — Chore execution

**Stage verdict: partially functional, source-verified.** The public gate chain, species compatibility, cash check, and direct labour/cash posting are live; interval enforcement at execution is defective (SC-02), one chore is a paid no-op (SC-01), and the per-herd chore cap is bypassed (SC-03).

## Complete trace

| Gate | Current truth | Evidence class | Exact symbol |
|---|---|---|---|
| Public tool / exact schema | `perform_species_chore`, domain `livestock`, phase `M/A/E`, order 94.7. Reads `herdId`/`herd_id`, `choreId`/`chore`, `operatorId`/`operator_id`, ignores `skill`. Both `chore` and `choreId` appear in the generated provider schema. | source-verified | `tools/registry/species-husbandry.ts:40-77`; `tools/input-schema-fallbacks.json#perform_species_chore` |
| Registration/availability predicate | Not gated by `LIVESTOCK_ONLY_TOOLS`; M/A/E phase via registry; dispatcher enforces phase and schema. Operator gate: `stockOperatorQualified` — empty/owner id is exempt; a hired hand must be available and carry the `ROUTINE_HUSBANDRY_SPECIALTY` seam, else `OPERATOR_NOT_QUALIFIED`. | source-verified | `tools/registry/species-husbandry.ts:55-67`; `engine/routine-husbandry.ts#stockOperatorQualified:151-169` |
| Handler | Resolves chore via `isSpeciesChoreId`, herd by id; `UNKNOWN_TASK`/`UNKNOWN_HERD`/`WRONG_SPECIES`; checks cash; dispatches a `match` over the nine chore ids; posts one labour-debit/cash-credit ledger entry and recomputes `finance.cashCents` from the ledger. | source-verified | `tools/registry/species-husbandry.ts:68-75`; `engine/species-husbandry.ts#performSpeciesChore:275-595` |
| Engine mutation | Per-chore patches on `speciesDetail`, top-level `HerdState` seams (`brooderTempC`, `yardSiting`, `waterReserveL`), care-ledger task records, `productUnits`/bucket draw, and `healthPct`. Egg lot appended to `state.inventory` for `collect_eggs`. | source-verified | `species-husbandry.ts:329-593` |
| Scheduler/Night caller | None. Chores are direct phase actions; the Night pass only *reads* their stamps (stage 5). No call to `recordDirectHerdChore` — see SC-03. | source-verified | `species-husbandry.ts:275-595`; `engine/herd-work.ts#recordDirectHerdChore:128-199` |
| Persisted state / invariants | `SpeciesDetailState` stamps; care ledger capped at 20 records; product buckets finite and non-negative; guardian-walk stamp invalid on an empty herd. | source-verified | `care.ts#MAX_CARE_TASK_RECORDS:165`; `invariants-livestock.ts:181-199,441-453` |
| Observation / alert | Success returns `{herdId, costCents, eggLotId?, floorEggContaminationPct?}`; failures return specific codes (`PRECONDITION_FAILED`, `WRONG_SPECIES`, `INSUFFICIENT_FUNDS`, `WITHDRAWAL_BLOCKED`, `INSUFFICIENT_PRODUCTION`, `UNKNOWN_TASK`, `UNKNOWN_HERD`). Due/next work is disclosed by `speciesChoreAlerts` and `get_species_status`. | source-verified | `species-husbandry.ts:251-261,351-450,570-594` |
| Ledger / NAV settlement | Labour debit / cash credit at `SPECIES_CHORES[choreId].costCents`; cash recomputed from `accountBalanceCents(ledger,'cash')`. Egg lot NAV is added via `state.inventory` value, but the matching inventory/livestock_sales posting is missing (SC-04). | source-verified | `species-husbandry.ts:553-580`; `engine/scoring.ts#collectRawSums:771-775` |

## Per-chore matrix (current source)

| Chore | Species | Cost / interval / health | Branch mutation | Consumer of the stamp |
|---|---|---|---|---|
| `check_brooder` | poultry | 900¢ / 7d / +1 | `brooderTempC = max(20, 33 - min(10, daysSinceBirth))`; top-level + detail stamp | `advanceSpeciesChoresNight` brooder-expiry/penalty (`species-husbandry.ts:970-986`) |
| `manage_litter` | poultry | 1,400¢ / 14d / +2 | `litterConditionPct += 20` (cap 100); `recordCareTask(...,'bedding')` | Night litter decay + low-litter health debit; `careStatus` bedding age |
| `collect_eggs` | poultry (layer) | 700¢ / 1d / 0 | Draws floor-adjusted `productUnits`/bucket, mints graded egg lot, clears floor-egg seams | `sell_product product=eggs`; egg cold-chain Night pass; `food-safety` contamination gate |
| `hoof_check` | small_ruminant | 1,600¢ / 60d / +2 | `lastHoofCheck*`; `recordCareTask(...,'foot_trim')` | Care ledger / health |
| `parasite_check` | small_ruminant | 1,800¢ / 45d / +3 | `lastParasiteCheck*`; `recordCareTask(...,'deworm')` | Care ledger / `lastVet*`, health |
| `walk_guardian_dogs` | working_dog | 800¢ / 7d / +1 | `lastGuardianWalk*` on detail and `guardianWalkYearIndex/Day` on `herd.predation` (only if live head) | `guardianWalkReduction` → `assignedGuardianReduction` → `predationRisk` |
| `repair_yard` | working_dog | 12,000¢ / 30d / 0 | Rewrites `yardSiting` (secured/sheltered/water) | `guardianWalkReduction` siting gate |
| `water_yard` | working_dog | 400¢ / 1d / 0 | `waterReserveL += 40`, `yardSiting.water = true`, `recordCareTask(...,'water')` | `guardianWalkReduction` live-water gate, care status |
| `mortality_pickup` | any | 1,200¢ / 7d / 0 | **none** — empty `match` branch | **no consumer** → SC-01 |

Each row is **source-verified** (`species-husbandry.ts:176-240,329-532`).

## Gate outcomes

- **Phase locks:** M/A/E only at the tool boundary; `advanceSpeciesChoresNight` returns unchanged state unless `clock.phase === 'night'` (`species-husbandry.ts:941`).
- **Species compatibility:** enforced twice — `detailKindFor(herd.speciesId)` must be non-null, and for all chores except `mortality_pickup` must equal `profile.species` (`species-husbandry.ts:288-292`).
- **Cash:** `state.finance.cashCents < costCents` → `INSUFFICIENT_FUNDS` before any mutation (`species-husbandry.ts:312-314`).
- **Repeat intervals:** **defective** — see SC-02. Execution dedup uses a single `lastChoreId` plus same year/day/phase; `collect_eggs` and `mortality_pickup` add same-day guards; other chores can be re-claimed in the same phase by alternating with any other chore, and across phases/days regardless of `intervalDays`. Intervals are consumed only by alerts and the Night missed-chore notices (`lastChoreOrdinal` at `species-husbandry.ts:121-172`, called at `:745` and `:992`).
- **Direct labour/cash posting:** present and balanced per entry; but no `recordDirectHerdChore`, so the per-herd 8-chore phase cap and overtime charge are bypassed (SC-03).

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Schema admits `chore`/`choreId`, `herdId`/`herd_id`, `operatorId`/`operator_id` | source-verified | fallback schema JSON + `TOOL_ARG_ALIASES` |
| Species/cash/operator gates | source-verified | `performSpeciesChore:288-314`, `stockOperatorQualified` |
| Direct labour/cash ledger posting | source-verified | `performSpeciesChore:553-580` |
| Intervals advisory / alternation repeat | source-verified | `performSpeciesChore:296-311`, `lastChoreOrdinal` call sites |
| Runtime idempotency of a 365-day call stream | not probed | no dispatcher probe |
