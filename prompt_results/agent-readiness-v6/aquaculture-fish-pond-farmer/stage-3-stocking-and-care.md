# Stage 3 - Stocking and care

**Run identity:** seed `1` · realism_v1 · standard opening · 365 days · source-only.
**Stage verdict:** Partially functional.

Stocking is a complete, guarded mutation. Care has a real nightly effect, but the paid visits bypass cash sufficiency, require a hired worker even when the owner is free, and the provider schema hides the ration option. Harvest does not clear the stocked-year stamps the season gate reads.

## Persona path

1. `stock_fish_pond({pondId, fingerlings})` in the day-60..330 window. It is refused outside the window, for a non-integer/zero count, above `floor(acres × 500)`, or without cash; the cost is `fingerlings × (200 + 100)`.
2. Each grow-out day, `manage_fish_pond({pondId})` (care) costs 500 cents, adds +10 health and stamps the care day. At Night a pond cared within the last three days gains +3 health instead of -2, and buffers mortality.
3. When oxygen is low, `manage_fish_pond({pondId, action:'aerate'})` costs 800 cents and lifts oxygen by 30; when disease pressure is high, `action:'treat'` costs 1,200 cents, cuts pressure by 50 and adds +5 health.
4. When condition is worn, `manage_fish_pond({pondId, action:'repair'})` restores points at 400 cents/point (full repair by default; `points` is not expressible in the provider schema) and writes the same condition to the structure.
5. Recovery: an unknown pond returns `UNKNOWN_ID`, an unstocked pond `POND_NOT_STOCKED`, a second same-day visit `ALREADY_CARED`/`ALREADY_AERATED`/`ALREADY_TREATED` - but the last three are unregistered codes (AQ6-05).

## Evidence matrix

| Gate | Public tool / action (exact schema keys) | Registration and availability | Handler → engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `stock_fish_pond` - schema keys `action, fingerlings, pondId, ppeStock, verb, dry_run`; `fingerlings` is untyped `{not:null}` | one entry, order 150, `livestock`, `M/A/E` | `stockFishPond` | none | sets `fingerlings, stockedYearIndex, stockedDay, growthDays:0, healthPct:100, survivalPct:100, lastCare..., ration:'plan'`; clears matured stamps | success data `{fingerlings, pondId}` | `livestock` debit / `cash` credit | `crop-animal-expansion.ts:548-579`; `animal-enterprises.ts:1202-1284` | source-verified |
| Reachable | one-time and season gates | handler | `fingerlings !== undefined` → `ALREADY_STOCKED`; `pondActionInSeason` → `OUT_OF_SEASON` + `get_lifecycle_chain` | none | season 60..330; carry-over allowed only for a pond stocked in an earlier year before day 60 | clean refusals (OUT_OF_SEASON registered) | no mutation | `animal-enterprises.ts:1212-1221,431-441`; `lifecycle-chains.ts:318-357` | source-verified |
| Reachable | quantity and cap | handler | safe integer ≥ 1; `fingerlings > floor(acres*500)` → `FINGERLING_CAP_EXCEEDED` + `build_fish_pond` | none | invariant repeats the cap (`invariants-extra.ts:238-242`) | cap refusal unregistered (AQ6-05) | no mutation | `animal-enterprises.ts:1222-1232,138` | source-verified |
| Reachable | cash | handler | `cashCents < fingerlings*300` → `INSUFFICIENT_FUNDS` + `borrow_operating_line` | none | opening cash and line as above | enabling tool registered | no mutation | `animal-enterprises.ts:1233-1241` | source-verified |
| Executed | `manage_fish_pond` care | one entry, order 152.6, `livestock`, `M/A/E`; schema has `action, pondId` but **no `ration` and no `points`** | `careForFishPond(state, pondId, clock, ration)` | Night reads the care stamp in `advanceAquacultureNight` | once per pond-day (`ALREADY_CARED`); health min(100,+10); ration stored; notice `POND_CARE` | `POND_CARE` maps to `manage_fish_pond` | `feed` debit / `cash` credit 500 | `crop-animal-expansion.ts:737-807`; `animal-enterprises.ts:1452-1531` | source-verified |
| Executed | `manage_fish_pond` aerate/treat | same entry | `aerateFishPond` / `treatFishPond` | Night carries oxygen/disease into health and mortality | once per pond-day; oxygen +30; disease -50; health +5 | notices `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT` | `fuel`/`veterinary` debit / `cash` credit 800/1,200 | `animal-enterprises.ts:555-677` | source-verified |
| Executed | `manage_fish_pond` repair | same entry; `points` dropped by the provider schema | `repairFishPond` | none | restores structure + pond `conditionPct`; `applyStructureConditionWrite` re-prices resale from the full basis | `POND_GRADE_READOUT` / status condition | `repairs` debit / `cash` credit `points*400`; NAV rises by basis/100 per point | `animal-enterprises.ts:685-764`; `machinery.ts:540-552` | source-verified |
| Guard gap | cash on care/aerate/treat | handler | **no `cashCents` check** before `postLedgerEntry` | none | negative cash is allowed by the ledger | no refusal | can drive cash negative (unlike build/stock/repair) | `animal-enterprises.ts:555-614,617-677,1452-1531` vs `714-721,1148-1155,1233-1241` | source-verified |
| Guard gap | worker on care/aerate/treat | handler | finds a `workerAvailable` hand in `state.labour.workers`; the owner is never considered | none | opening has no `labour` seam | `WORKER_UNAVAILABLE` + `hire_worker` | no mutation | `animal-enterprises.ts:571-580,633-642,1472-1481` | source-verified |

## Ration arithmetic (source-verified)

`advanceAquacultureNight` increases `growthDays` by 1 at `healthPct >= 50`, or by 0.5 with ration `under`, and by 0 below 50 health (`animal-enterprises.ts:923-927`). `ration:'over'` adds 0.2 resource stress and -3 health per Night. The status tool publishes the ration actually persisted, but the only tool that can set it (`manage_fish_pond`) does not declare `ration` in its provider schema. A model that only sends declared keys is stuck on `plan`.

## Committed-artifact note

`tests/unit/entity-readiness/animals-fish-pond.test.ts` exercises stocking, care, ration and repair through direct engine calls and builds a 1-acre pond on the 40-acre opening field; `tests/unit/engine/crop-animal-expansion.test.ts:77-97` grows a pond by calling `advanceAquacultureNight` directly. They do not prove the provider schemas or the public activation path.

## Findings in this stage

- **AQ6-08 (Medium)** - harvest does not clear `stockedYearIndex`/`stockedDay`, so an off-season restock is admitted (see stage 5/7).
- **AQ6-12 (Medium)** - care/aerate/treat bypass cash sufficiency.
- **AQ6-13 (Medium)** - `manage_fish_pond` schema omits `ration` and `points`.
- **AQ6-14 (Medium)** - care/aerate/treat require a hired worker and ignore owner labour.
- **AQ6-05 (High)** - `ALREADY_CARED`, `ALREADY_AERATED`, `ALREADY_TREATED`, `NOTHING_TO_REPAIR`, `FINGERLING_CAP_EXCEEDED` are unregistered.

## What is not proved

The Night health/mortality curve and the actual survival after a full 120-day grow-out were not executed; they were read from source and from the committed test assertions.
