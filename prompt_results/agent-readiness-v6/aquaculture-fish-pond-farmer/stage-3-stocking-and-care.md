# Stage 3 — Stocking and care

**Header:** seed not executed (intended `--seed 1`); ruleset `realism_v1`; opening scenario default `buildStartingState`; horizon 365 days / 1,460 ticks. **No runtime probe.**

## Public tools and exact schema

- `stock_fish_pond` — order 150, `livestock`, `M/A/E`. Generated schema properties: `pondId` (string), `fingerlings` (`{"not":{"type":"null"}}`, not typed `integer`), `action`, `verb`, generic keys; `additionalProperties` is closed on the provider schema, but the dispatcher validates against `validationSchemaFor('livestock', true)`.
- `manage_fish_pond` — order 152.6, `livestock`, `M/A/E`. Generated schema properties include `action` (any), `pondId`, `ration` (`not null`), plus unrelated generic keys. **`points` is absent and is rejected with `VALIDATION_ERROR` (`must NOT have additional properties`)** even though the handler reads it — verified by module-level `validateToolArgs` (F14-11).
- `get_fish_pond_status` — order 152.5, `livestock`, `*` — read-only view of health, ration, oxygen, disease, condition, water and estimated harvest weight.

## End-to-end trace (evidence matrix)

| Step | Source symbol | Behaviour / persisted result | Evidence |
|---|---|---|---|
| Admission | `registry.ts#availableToolsForState` | both actions admitted in M/A/E, no `aquaculture` prerequisite | source-verified (introspection) |
| Stock handler | `crop-animal-expansion.ts` entry 150 | `stockFishPond(state, pondId, fingerlings, clock)`; propagates `enablingTool` | source-verified |
| Stock validation | `animal-enterprises.ts#stockFishPond` (L1290) | unknown pond → `UNKNOWN_ID`; already stocked → `ALREADY_STOCKED` (**one-time stocking**); season gate `pondActionInSeason` (day 60–330, or carry-over before day 60 for a pond stocked in an earlier year) → `OUT_OF_SEASON` (`get_lifecycle_chain`); non-safe-int or <1 → `INVALID_QUANTITY`; `perAcreCap = floor(acres × 500)` → `FINGERLING_CAP_EXCEEDED`; cost = `fingerlings × (200+100)`; cash check → `INSUFFICIENT_FUNDS` (`borrow_operating_line`) | source-verified |
| Stock posting | `stockFishPond` + `ledger.ts#postLedgerEntry` | ledger `livestock` debit / `cash` credit for `fingerlings × 300`; `finance.cashCents` re-derived | source-verified |
| Stock state | `stockFishPond` | sets `fingerlings`, `stockedYearIndex/Day`, `growthDays: 0`, `healthPct: 100`, `survivalPct: 100`, `lastCareYearIndex/Day`, `ration: 'plan'`; strips prior maturity stamps | source-verified |
| Care handler | `crop-animal-expansion.ts` entry 152.6 | maps `action`: `aerate`|`treat`|`repair` else **defaults to `care`**; reads `ration` (`under`/`over` else `plan`). Rejections return `data: {}` — engine `enablingTool` is dropped (F14-11) | source-verified |
| Care engine | `animal-enterprises.ts#careForFishPond` (L1540) | one visit per pond-day → `ALREADY_CARED`; owner allowed when fatigue < 90, otherwise a `workerAvailable` hand; cost `500` (×1.5 over, ×0.75 under) posted `feed`/`cash`; health +10 (cap 100); stamps `lastCare*` and `ration`; appends `POND_CARE` notice | source-verified |
| Aeration engine | `animal-enterprises.ts#aerateFishPond` (L640) | needs a **hired** worker (`workerAvailable`) else `WORKER_UNAVAILABLE` (`hire_worker`); one/day; posts `fuel`/`cash` 800c; oxygen +30 | source-verified |
| Treatment engine | `animal-enterprises.ts#treatFishPond` (L702) | needs a hired worker; one/day; posts `veterinary`/`cash` 1200c; disease −50, health +5 | source-verified |
| Repair engine | `animal-enterprises.ts#repairFishPond` (L770) | requires structure entry; `NOTHING_TO_REPAIR` at 100; restore = `points` if positive else all missing (tool cannot send `points`); cost = `restore × pondRepairCentsPerPoint(structure)`; `INSUFFICIENT_FUNDS` (`borrow_operating_line`); writes via `applyStructureConditionWrite` and updates `pond.conditionPct` | source-verified |
| Repair price | `animal-enterprises.ts#pondRepairCentsPerPoint` (L157) | `max(400, ceil(fullConditionValue/100))` — for a 40-acre pond (16,000,000c) this is **160,000c per condition point**, while `get_fish_pond_status` advertises `repairCentsPerPoint: 400` (F14-08) | source-verified (arithmetic) |
| Observation | `observe-views.ts` / `observe-alerts.ts` | `POND_CARE`, `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT` map to `manage_fish_pond`; `get_fish_pond_status` reports live `healthPct`, `ration`, `oxygenPct`, `diseasePressurePct`, `conditionPct`, `estimatedHarvestLb` | source-verified |
| Invariants | `invariants-extra.ts#assertExpansionState` | fingerlings safe int ≥0 and ≤ `floor(acres×500)`; health/survival 0..100; growthDays 0..120 | source-verified |
| NAV | `scoring.ts#environmentalQualityBreakdown` | care/aerate/treat/repair only move cash vs expense accounts; structure resale and write-down tracked by the generic structure loop | source-verified |

## Recovery paths

- Insufficient cash for stocking → `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` (handler propagates it).
- Invalid pond → `UNKNOWN_ID`; repeat stocking → `ALREADY_STOCKED`; over-cap → `FINGERLING_CAP_EXCEEDED`; out-of-season → `OUT_OF_SEASON`.
- Care/repair rejection: code is specific but **not** the enabling tool (`manage_fish_pond` returns `data: {}`), so the agent is not told `hire_worker` / `borrow_operating_line` / `get_lifecycle_chain`.
- An unknown `manage_fish_pond` `action` silently performs `care` (no validation error).

## Gate verdicts

- **Exposed:** yes.
- **Reachable:** yes (season, cash, cap all state-derived and checkable).
- **Executed / Effective:** yes — stocking, health/oxygen/disease/condition all mutate real pond state; costs post to the ledger.
- **Observable / recoverable:** partial — readouts are good, but response `enablingTool` is dropped on `manage_fish_pond` failures and partial repair is not expressible.
- **Settled / durable:** yes — state persists on `extendedSystems.aquaculture`, validated each tick.
