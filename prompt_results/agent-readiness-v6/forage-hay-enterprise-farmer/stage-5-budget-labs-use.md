# Stage 5 — Budget, labs, and use

Audit run header: seed=1 (`--seed 1`) | ruleset=realism_v1 (standard) |
opening=standard `buildStartingState` (F-001, 40 ac, $100,000 cash) |
horizon=365 days (Y0 D1..D365) | runtime=not re-probed.

## Scope

`manage_forage action=budget`, `manage_forage action=test`,
`forageCoverDays`, and optional `mix_tmr` / `manage_livestock action=feed`;
verify delayed RFV result, inventory revaluation, feed consumption and budget
effects without inventing a second feed ledger.

## Trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | Same `manage_forage` entry (`action=budget|test`); `mix_tmr` in `inputs` domain (M/A/E, requires a serviceable `tmr_mixer`); `manage_livestock action=feed` in the livestock domain (visible once a herd exists). | source-verified |
| Reachable | `testForageLot` requires an existing non-depleted lot with positive held inventory, fewer than 24 pending tests, and at least 4,500 cents cash (`INSUFFICIENT_FUNDS` otherwise). `setForageBudget` requires a finite non-negative integer ≤ `MAX_FORAGE_BUDGET_HEAD_DAYS` and a closure that fits safe-integer kg/cents. | source-verified |
| Executed | `test` → `testForageLot` charges `FORAGE_TEST_COST_CENTS` (4,500) via `pay(..., 'crop_protection')`, mints `FORAGE-TEST-<year>-<day>-<seq>` and stamps `resultDay = yearIndex×365 + day + FORAGE_TEST_TURNAROUND_DAYS` (3), from the shared dependency-free constant also published as `status.labTurnaroundDays`. `budget` → `setForageBudget` persists `{targetHeadDays, note, setYearIndex, setDay}` and returns `coverDays` + `budgetClosure`. | source-verified |
| Effective — lab | Night `advanceForageNight` resolves a test once `ordinal ≥ resultDay`: `rfv = round(baseQualityPct + (uniform(seed,'forage',day,'test:<id>') − 0.5)×16)`; revalues `lot.valueCentsPerKg = max(6, round((priorValue/priorRfvFactor) × clamp(rfv/100, 0.6, 1.2)))`; rewrites `held.valueCents = round(held.quantity × valueCentsPerKg)` and `held.testedRfv = rfv`; drops resolved tests from the pending list. Repeated tests replace the prior factor rather than compounding (prior factor divided out). | source-verified |
| Effective — budget | `forageBudgetClosure` derives winter demand from `dailyWinterStoredForageRationKgPerHead` (mid-winter day 350, range housing, −2 °C) for herds with a hay/silage ration; cover head-days = `min(hayCover, silageCover)` (a zero-demand product counts as ∞); emergency kg = `ceil(target×demand − available)` of hay and silage at `NOMINAL_FEED_VALUE_CENTS_PER_KG` (30 c/kg). Night `applyForageBudgetClosure` buys the deficit once per crop-year (key `FORAGE-EMERGENCY-FEED-<year>`), posts `inventory`/`cash`, appends the emergency lots, and emits `FORAGE_FEED_COVER_SHORTFALL`. When cash is insufficient it emits `FORAGE_FEED_PURCHASE_UNFUNDED` (enabling `borrow_operating_line`) and leaves the marker absent so a later Night retries. | source-verified |
| Effective — use | The live consumer is the livestock tick (`src/farmbench/engine/livestock-tick.ts#…` winter switch): outside the pasture growing season it computes the stored-forage shortfall and calls `topUpWinterReserve` → `consumeStoredForage`, drawing hay/silage FIFO from `state.inventory` at lot book value; consumed value prices `feedQuality` and the herd feed reserve. It reads the same `hay` inventory lot the bale created, so there is no parallel feed ledger. `forageCoverDays` = provenance-lot kg ÷ Σ(head × `dailyForageAllowanceKgPerHead`). `dailyForageAllowanceKgPerHead` is the winter hay+silage ration, with a 0.1 kg/head/day fallback for ration-fed species. | source-verified |
| Observable | `status` exposes `pendingTests` count, `budget`, `budgetClosure`, `coverDays`, `availableKg`, `emergencyFeedLots`; `forageAlerts` emits `forage:cover` (high) when a budget is set and closure shortfall > 0; observation herds carry `coverDaysRemaining`. | source-verified |
| Settled/durable | Budget persists across years (no year-boundary reset; `setYearIndex/Day` is provenance). Emergency feed purchase is once per year. Test fee posts to the ledger; lab revaluation changes NAV (inventory) once. No second ledger account is created for feed use; the herd feed reserve carries the value into consumption. | source-verified |

### Turnaround verification (shared authority)

`FORAGE_TEST_TURNAROUND_DAYS` lives in
`src/farmbench/engine/forage-constants.ts` (value `3`), is re-exported by
`forage.ts`, used by `testForageLot` for `resultDay`, and published to agents by
`manage_forage` as `labTurnaroundDays`. `advanceForageNight` is the single
resolver — no mail-routing path is required, and the result is state- and
seed-derived (no caller price mark).

## Defects found in this stage

- **F-04 (Low)** — `manage_forage` advertises `budget` as `{type:'number',
  minimum:0}` in its input schema, but the handler reads `budget` as a fallback
  for the `note` string (`stringArgAny(input, 'note', 'budget')`). A caller
  sending `{action:'budget', budget: 2000}` gets `OK` with `targetHeadDays: 0`
  and an empty note.
- **F-06 (Low)** — `forageCoverDays` / `availableForageKg` only count seam
  provenance lots, while `forageBudgetClosure` counts all hay/silage inventory.
  Emergency feed lots (`FORAGE-EMERGENCY-FEED-*`) and `manage_pasture cut` hay
  are excluded from `coverDays`, so `coverDays` can read 0 while the closure
  reports full cover.
- **F-07 (Low)** — the lab fee is posted to the `crop_protection` account
  (`testForageLot`), which is semantically wrong for a lab analysis and makes
  the ledger readout misleading (no `lab`/testing account exists).

## Stage verdict

**Functional in source; runtime not re-probed.** Budgets, delayed RFV results,
inventory revaluation and home-grown feed consumption are all wired to
persisted state with a single shared turnaround constant; the three Low defects
above are schema/readout drift.
