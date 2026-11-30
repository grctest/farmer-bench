# Findings and fixes — dry bean

## Severity-ranked findings

### F-DB-01 — Medium — 22% severe-moisture gate and splits/foreign-material dock lack a bean-explicit refusal table
- File/symbol: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (generic moisture/grade path; no `dry_bean`-named refusal matrix).
- Caller chain: sale tools → `settledLotPriceCents` → `buildSettlementTicket`; DON path via `donAdjustedMycotoxinRisk`.
- Persisted before/after: wet/split lot persists with generic dock; bean-specific refusal threshold not persisted.
- Ledger/NAV effect: dock posts but bean-severity pricing may be understated.
- Evidence class: source-verified (absence confirmed by grep: no `dryBean*Refusal*`/`DRY_BEAN_MOISTURE*` gate symbol).
- Fix: add a bean-explicit moisture/splits refusal matrix consumed by `settledLotPriceCents` before ticket build; persist the refusal reason on the lot.
- Positive regression (P): harvest at target moisture and dry below 35 C → no refusal; assert grade, fuel/shrink cost, NAV.
- Negative regression (N): harvest above 22% and hold hot → bean refusal/dock identical at `spot_elevator`, `coop_contract`, `food_hub`; assert ticket cents.

### F-DB-02 — Low — Unharvested-residue state is implicit (no bean-named horizon marker)
- File/symbol: `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (generic resume only).
- Caller chain: rollover → `autoResumeDecision` → next-season field state.
- Persisted before/after: shattered stand persists generically; cause not named.
- Ledger/NAV effect: none direct; diagnostic friction.
- Evidence class: source-verified.
- Fix: persist an `unharvested_dry_bean` horizon marker on field history; surface in `observe-alerts`.
- Positive regression (P): timely harvest → no marker; assert clean history.
- Negative regression (N): omit harvest past `DRY_BEAN_SHATTER_DEADLINE_DAY` → marker present next season; assert marker + shatter loss.

### F-DB-03 — Low — Bean fungicide spray window alert is generic, not bean-bound
- File/symbol: `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` (generic pressure; no bean-window alert).
- Caller chain: `observe-alerts` surfaces pressure; no bean-specific window deadline.
- Persisted before/after: pressure persists; window urgency not persisted.
- Ledger/NAV effect: none direct; mistimed spray risk.
- Evidence class: source-verified.
- Fix: add a bean-bound fungicide-window alert naming field id, deadline and enabling spray tool.
- Positive regression (P): timely spray → lower `sclerotiniaTimingGrade` penalty; assert grade and spray cost.
- Negative regression (N): skip window after sunflower → full timing penalty at every buyer; assert grade dock.

## Resolved since prior audit

- Prior DB-H1 (35 C ceiling unenforced, cap 60 C): **resolved** — `src/farmbench/engine/drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` with `maxDryingAirTempCForCrop` exists; overheat flows into `cropHeatDamageShare`.
- Prior DB-H2 (no pod-shatter timer): **resolved** — `src/farmbench/engine/crop-quality.ts#DRY_BEAN_SHATTER_DEADLINE_DAY` plus `dryBeanPodShatterLb`, called from `src/farmbench/engine/crop-completion-harvest.ts` and `src/farmbench/engine/observe-alerts.ts`.
- Prior DB-H3 (Sclerotinia window not bean-specific): **resolved as wired-generic** — `sclerotiniaTimingGrade` is live in `crop-completion-harvest.ts`; bean-bound alert remains as F-DB-03.
- Prior DB-M2 (overheat recovery generic only): **resolved** — `clampDryBeanHeatRecovery` is bean-named and consumed in `src/farmbench/engine/drying.ts`.

## Verified as current (not findings)

- Catalog windows/GDD/flags match `src/farmbench/catalog/data/crops/dry_bean.json`.
- `rotationPathogenPressure`, `mycotoxinRiskIndex`, `donAdjustedMycotoxinRisk`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks` all live with callers.
- `GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket` is the single valuation path at every outlet.
