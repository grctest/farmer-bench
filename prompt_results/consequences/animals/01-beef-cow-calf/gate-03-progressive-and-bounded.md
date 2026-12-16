# Gate 3 - Progressive and bounded

Prompt `01-beef-cow-calf` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Tool/action**: repeated omission across ticks; overstocking; disease exposure; undisposed carcass.
- **Engine mutation**: `src/farmbench/engine/livestock-reserves.ts#dailyMortality` starts at
  `0.0002/day` and adds bounded cause-specific rates (feed, water, condition, health, thermal,
  crowding, disease, colostrum, mineral) with `rate` clamped to 1 and integer head loss;
  `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` carries a fractional
  `mortalityDebt` clamped to `[-0.999, 0.999]`.
- **Overstocking**: `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`,
  `#overstockingMortalityUplift`; density ratio uses `HERD_HOUSING_CAPS`.
- **Disposal**: `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge` grows
  exponentially with late days toward `#DISPOSAL_COMPOUND_CAP_CENTS`, with an outbreak
  probability capped by `DISPOSAL_COMPOUND_OUTBREAK_CAP`.
- **Persisted state**: condition, health, mortality debt, disease severity/days, disposal clock.
- **Observation**: `HERD_ATTRITION`, `HERD_PREVALENCE`, `DISPOSAL_COMPOUND` notices; reserve alerts.
- **Recovery**: feed/water, thinning, treatment, disposal.
- **Ledger/NAV**: mortality write-off through `livestockWriteOffEntries`; disposal fine through
  `postLedgerEntry`.

Witness: rates and clamps are explicit and integer-settled. Caveat (see finding FB-05): the
disposal charge is keyed once per death movement
(`disposalCompoundedMovementIds`), so after the first posting the same movement is skipped
on later nights even as `daysLate` grows - the curve is bounded but the escalation is one-shot.

Result: **PASS with caveat** (bounded; nightly escalation partial).
