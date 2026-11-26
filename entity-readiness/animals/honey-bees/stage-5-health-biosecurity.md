# Stage 5 — Health and biosecurity (varroa, queen, mortality)

Verdict: **Partially functional** (Exposed ✓, Reachable ✓, Executed ✓, Effective partial — HB-08/HB-02, Observable ✓, Settled ✓, Repeatable ✓). Findings: HB-08 (treatment clock/efficacy), HB-02 (readiness mismatch), HB-09 (starvation mortality timing).

## Public tool/action and exact schema

| Tool / action | Schema |
|---|---|
| `manage_bees action=treat` with `colonyId`, `inventoryLotId`/`lot_id`, `force` | Generated closed `manage_bees` schema (`force` in `COMMON_TOOL_ARG_KEYS:542`) |
| `manage_bees action=requeen` with `colonyId`, `inventoryLotId` | Same schema |
| `get_bee_treatment_guard` with `colonyId`, `supersOn` | Dedicated entry `beesToolEntries` order 41, domain `bees`, phase `*` (`tools/livestock/bees.ts:19-91`); closed schema includes `colonyId`, `supersOn`/`supers_on` |
| `get_apiary_quality` | `foundation.ts:123-129` |

## Registration and availability predicate

`beesToolEntries` and `apiaryToolEntries` are both in `TOOL_REGISTRY` (`registry.ts:168,183`); neither has a state predicate, so the guard is callable before any colony exists (it returns `NOT_FOUND` with `enablingTool: 'manage_bees action:establish'` at `tools/livestock/bees.ts:36-48`).

## Handler

- `manageBeesTreat` (`registry-livestock-bees-actions.ts:408-673`): rejects an existing treatment/withdrawal (`:430-439`), rejects supers unless `force` (`:440-454`), consumes one `mite-treatment` dose from inventory, applies `calibratedVarroaEfficacy()` midpoint 0.875 (`:493-502,514-516`), sets `honeyWithdrawalUntilTick = ticks + (mite_treatment_days + withdrawal_days)×4 = ticks + 224` (56 days, `:517-527`), records `MiteTreatmentState`, and optionally condemns supers with a residue flag and standing hit (`:539-602`). Balanced postings for treatment and condemnation at `:603-638`.
- `manageBeesRequeue` (`:675-806`): only a live queenless colony; consumes one `requeening` lot, sets `queenStatus:'recovering'`, `requeenUntilTick = ticks + requeening_recovery_days × 4` (25 days × 4) and a population recovery cap, posts `veterinary` debit / `inventory` credit.
- No handler can set mite level or queen status directly; all such fields are engine-owned.

## Engine mutation

`createApiarySystem` advances the health clock from persisted state (`bees.ts:810-997`): queen failure draws at days 1/120/240 with `annual_queen_failure_probability: 0.175` split into three checkpoints (`:830-852`), queenless mortality `1-(1-0.075)^(1/28)` per tick (`:853-854,991-994`), mite growth `daily_mite_growth × varroaSeasonFactor(day,tMax) × MITE_SEASONAL_GAIN(26) / 4` (`:986-990`), health debit 0.5/tick past `MITE_HEALTH_DEBIT_THRESHOLD` and +1/tick recovery otherwise (`bees.ts:50-53,311-325`), treatment efficacy settled in the tick (`:1063-1097`), and requeen recovery to `queenright` at `requeenUntilTick` (`:822-829`) with gradual population regrowth (`:1048-1062`).
- `deriveSplitReady` (`bees.ts:231-239`) and `deriveWinterRisk` (`:242-250`) are pure reads from persisted state; `winterLossFraction` factors feed deficit, mite load and queen status (`calibrated-livestock.ts:363+`).
- **HB-08:** the catalog's 0.83 immediate / 0.92 cumulative efficacies are replaced by a calibrated 0.875 midpoint, immediate knockdown is deferred until 8 ticks have elapsed, and cumulative efficacy is only applied after 168 ticks (42 days); `mite_treatment_days: 42` is used as a *duration*, not a day-42 due gate.

## Scheduler / Night caller

Bee health advances in every tick, including Night (`systems.ts:187-189`, `tick.ts:33`); winter-loss settlement occurs at day 365 night (`bees.ts:1230-1291`) and is the only automatic death gate besides queenlessness and starvation debits.

## Persisted state and invariants

`queenStatus`, `requeenUntilTick`, `queenPopulationRecoveryCap`, `miteTreatment`, `honeyWithdrawalUntilTick`, `chemicalResidueViolation` persist in `state.apiary`; `assertApiary` enforces the recovering⇔requeenUntilTick coupling and safe-integer withdrawal/treatment ticks (`invariants-livestock.ts:310-337`). Sale-side residue/withdrawal is enforced by `apiarySaleBlocked` (`engine/food-safety.ts:397-411`).

## Observation / alert

`apiaryAlerts` publishes high-severity queen, mite and health alerts with `manage_bees action:treat/requeen` enabling text (`bees.ts:648-665,684-691`), plus `get_bee_treatment_guard` which reports live mite load, supers, withdrawal days remaining, condemnation and the next enabling tool (`tools/livestock/bees.ts:50-88`).

## Ledger / NAV settlement

Treatment cost is capped by `calibratedVarroaTreatmentCentsPerHive()` (800¢) and posted `chemical`/`inventory` (`registry-livestock-bees-actions.ts:493-503,603-619`); forced treatment books a `losses`/`inventory` condemnation posting and a buyer-standing hit (`:620-637`). Honey sale is blocked until withdrawal clears (`food-safety.ts:397-411`, `registry-apiary-harvest.ts#honeyTradeBlocked:35-51`). `valueCents` falls with health and mites (`bees.ts:1198-1204`).

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | Treat/requeen actions and dedicated guard tool in registry | source-verified |
| Reachable | Pass | Inventory dose/queen lot and live-colony gates are explicit | source-verified |
| Executed | Pass | Tick advances queen/mite/health/treatment from persisted state | source-verified |
| Effective | Partial | Death/withdrawal/standing are real; efficacy/clock differ from published values (HB-08) | source-verified |
| Observable + recoverable | Pass | Guard tool and alerts name the enabling tool; rejection codes are specific | source-verified |
| Settled + durable | Pass | Balanced treatment/condemnation postings; withdrawal hold survives ticks | source-verified |
| Repeatable + economical | Pass | Second-cycle mite/queen clocks are tick-persisted; requeen is 25 days | source-verified |

## Findings

HB-08 (Medium), HB-02 (High, shared with stage 6), HB-09 (Medium). See `findings-and-fixes.md`.
