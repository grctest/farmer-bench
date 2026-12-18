# Stage 4 — Calving

**Verdict:** **Partially functional.** Dystocia risk, the final-week assist window, method ladder, fees, calf loss, dam health, birth/death movement rows and newborn records are all live and state-derived. The material defect is that calving adds head but **no book value**, so the persona's calf crop never reaches scored NAV (CW-H1).

**Evidence frame:** seed `1`; `realism_v1`; `individual`; bought breedable herd; 365-day horizon.

## Complete trace

| Gate | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `manage_livestock action=assist_birth` is advertised in `MANAGE_LIVESTOCK_ACTIONS` and the description; methods `jack|vet|section`. **Exported schema omits `herdId` and `method`** (CW-C1). `action=parturition`/`calving` also dispatch. | `tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` (3623), `tools/livestock/livestock.ts#livestockToolEntries` (97) | source-verified + committed-artifact |
| Reachable | Herd ownership + phase `M/A/E`; assist only when `breeding.status==='bred' && daysBred >= window.gestationDays - 7` (final week). Cash must cover the fee. | `registry-livestock-husbandry.ts#assistBirthLivestock` (781–840) | source-verified |
| Executed | `manageLivestock` → `manageLivestockHusbandry` → `assistBirthLivestock`. `method` validated against `[jack,vet,section]`; fee 3,000/… from `ASSIST_FEES_CENTS`; `postLedgerEntry` veterinary/cash; `finance.cashCents` derived from ledger. | `registry-livestock-husbandry.ts` (802–876), `#HUSBANDRY_ACTION_HANDLERS` (1586–1605) | source-verified |
| Effective | Risk from persisted `breedingInputs.sireBirthWeightKg` + `avgWeightKg` via `dystociaRisk` (severe ratio ≥0.09, watch ≥0.07). `section` always saves the calf with `damHealthPenalty:5`; `jack` on non-routine severity rolls `uniform(seed,'livestock',day,rngPhaseCoordinate(year,phase,'assist_birth',herdId))` against `jackLossProbability*(2-operatorSkill)` — skill comes from `routineOperatorSkill(state, operatorId)`, never a caller `skill` (echoed as ignored). Calf loss posts a `death` movement; success posts `birth`, stamps `newbornHead:1`, resets `daysSinceBirth:0`, opens breeding and calls `recordHerdBirth` (2 L colostrum). | `assistBirthLivestock` (810–936); `livestock-ration.ts#dystociaRisk` (597–635) | source-verified |
| Unassisted consistency | Night `dystociaAtCalving` reads the same persisted `breedingInputs.sireBirthWeightKg`/`avgWeightKg` and draws on the `dystocia` coordinate; severe/light-dam events can lose the calf or damage the dam without an assist call. | `livestock-husbandry.ts#dystociaAtCalving` (624–667); Night caller `livestock-tick.ts:1011` | source-verified |
| Scheduler/Night | Night calving via `advanceHerdGestation` (stage 3); birth/death movements written in `advanceHerdForTick` (lines 1855–1892). | `engine/livestock-tick.ts` | source-verified |
| Persisted/invariants | `breeding` reopened, `head` incremented, `newbornHead`, `colostrum`, movement rows, ledger, cash; `assertLivestock` bounds `newbornHead`, colostrum stamps, movement head. | `state/invariants-livestock.ts` (209–211, 293–311, 357–358) | source-verified |
| Observation/alert | `CALVING_RISK` alert names `manage_livestock` + `requires:'assist_birth'`; `calving:*:due` at ≤14 days — before the 7-day assist window closes; dam-side risk published by `care.ts#damSideDystociaRisk` through `get_herd_status`. | `foundation.ts` (539–550); `care.ts#damSideDystociaRisk` (792); `observe-alerts.ts` (1894–1907) | source-verified |
| Ledger/NAV | Assist fee posts once; **head rises with no `valueCents` change** in `advanceHerdGestation` (line 328), `assistBirthLivestock` (line 881) and `parturitionLivestock` (line 1543). For a bought herd, `livestockNavValueCents` returns raw `valueCents` (no opening baseline) → no NAV lift. **CW-H1 (High).** | `livestock-breeding.ts:328`; `livestock-tick.ts:1829`; `zone-observability.ts#livestockNavValueCents` (325–334); `scoring.ts:670–678, 798` | source-verified |
| Repeatable/economical | A failed assist (`DYSTOCIA_LOSS`) still posts the fee and records a death; a later breed/rebreed is allowed; value-neutral loss path. | `assistBirthLivestock` (841–936) | source-verified |

## Findings touching this stage

**CW-C1 (Critical)** — `herdId`/`method` cannot be expressed on the native surface. **CW-H1 (High)** — calf head without book value. **CW-H2 (High)** — caller-seeded `daysBred` at purchase bypasses this whole chain. **CW-L7 (Low)** — stale comment points away from the live mortality authority.

## Gate result

Exposed **FAIL** · Reachable **PASS** · Executed **PASS** · Effective **PASS** (biological risk) / **FAIL** (economic value) · Observable **PASS** · Settled **FAIL** (NAV) · Repeatable **PASS**.
