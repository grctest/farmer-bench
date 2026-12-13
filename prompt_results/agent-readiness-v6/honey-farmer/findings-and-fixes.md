# Findings and fixes - honey-farmer

All findings are **source-verified** against current source (no runtime probe
authorized). Rank: Critical / High / Medium / Low.

## Summary

Critical 0 - High 2 - Medium 0 - Low 3

| ID | Rank | Title |
|---|---|---|
| HNY-01 | High | No apiary enterprise margin view |
| HNY-06 | High | `manage_bees action=storage` revalues honey lots from caller inputs |
| HNY-07 | Low | `deriveSplitReady` has no production caller |
| HNY-08 | Low | `labourRateCentsPerHour` read by handler but rejected by the generated schema |
| HNY-09 | Low | `sell_honey`/`sell`/`trade` actions fall through to `VALIDATION_ERROR` |

## HNY-01 (High): no apiary enterprise margin - an apiary-only season cannot be reconciled

- **Evidence:** source-verified (absence). No `apiaryEnterpriseBudget`,
  `apiaryEnterpriseObservation`, apiary margin or apiary budget symbol exists in
  `src/farmbench/engine`; `get_profit_levers`
  (`src/farmbench/tools/registry/profit-levers.ts`) has no apiary lever, while
  `src/farmbench/engine/flower-enterprise.ts` provides the flower enterprise budget.
- **Where:** apiary economics are scattered across
  `src/farmbench/engine/bees.ts#createApiarySystem` (feed/winter),
  `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
  (labour/revenue), `src/farmbench/tools/livestock/registry-apiary-upkeep.ts`
  (storage/move), and the treatment/water/contract handlers.
- **Why:** an apiary-only agent must hand-reconcile ledger postings; the observation
  layer cannot disclose margin or a next enabling tool for a losing apiary.
- **Fix:** add `apiaryEnterpriseBudget(state)` and `apiaryEnterpriseObservation(state)`
  (e.g. in `src/farmbench/engine/apiary-quality.ts` or a new
  `src/farmbench/engine/apiary-enterprise.ts`) that aggregate posted honey revenue,
  pollination income, and feed/treatment/water/storage/labour/contract costs by season,
  publish them through `buildObservation` (`src/farmbench/engine/observe.ts`) and a
  `get_profit_levers` apiary lever, and add a fixed-seed apiary-only reference run.
- **Positive regression:** after one harvest, one feed and one treatment, the apiary
  margin equals the ledger sums for apiary revenue and cost accounts.
- **Negative regression:** a run without an apiary reports no apiary margin section and
  the margin is never derived from caller-supplied prices.

## HNY-06 (High): `manage_bees action=storage` revalues honey lots from caller inputs

- **Evidence:** source-verified.
  `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage`
  reads caller `moisturePct`, `floralPurityPct`, `tempC`, `humidityPct`, `days`,
  persists them on every colony, computes `apiaryStorageQuality(...)`, and then maps
  every `honey_extracted` lot to
  `valueCents: round(lot.valueCents * gradeMultiplier(stored.grade) / max(0.25, priorMultiplier))`.
  Carryover cost comes from `honeyStorageEconomics`
  (`registry-apiary-upkeep.ts#honeyStorageEconomics`), whose `weeksCarried`,
  `channelCapLb`, `priceCentsPerLb`, `storageBookedLb` and `unsoldLb` are also
  caller-supplied, so `weeksCarried: 0` zeroes the charge.
- **Where:** `registry-livestock-bees-storage.ts#manageBeesStorage`;
  `scoreFarmRun` inventory bucket (`src/farmbench/engine/scoring.ts`) and
  `navBreakdown` inventory bucket consume `lot.valueCents`;
  `src/farmbench/engine/state/invariants.ts:1454` only range-checks the value.
- **Why:** a caller can pass ideal conditions (moisture <= 18.6, temp <= 30,
  humidity <= 65, short days) and revalue every lot upward (up to x2.5 from
  `processing` to `A`), inflating NAV and end-of-run score with no real improvement.
  Sale revenue is capped by `honeyStateGrade`, but the inflated book value still
  distorts NAV/score until sold, and the `livestock_sales` true-up absorbs the
  difference on sale.
- **Fix:** in `manageBeesStorage`, treat caller `moisturePct`/`floralPurityPct`/`tempC`/
  `humidityPct`/`days` like the harvest path does (`ignoredArgs`) and derive the
  conditions from persisted state (`entry.storageTempC`, `storageHumidityPct`,
  `storageDays` advanced by `advanceHoneyStorage` from ambient weather); revalue only
  through one shared helper that caps a lot at `quantity * basePrice * gradeMultiplier`;
  add an invariant that a honey lot's `valueCents` equals the grade-derived value; and
  price carryover from persisted storage weeks, not caller args.
- **Positive regression:** with a C-grade lot and ideal caller-supplied conditions, the
  lot value stays at the C-grade value and the response echoes the keys as
  `ignoredArgs`.
- **Negative regression:** a lot cannot be revalued above its grade-derived cap, and
  `weeksCarried: 0` cannot zero a real carryover charge.

## HNY-07 (Low): `deriveSplitReady` has no production caller

- **Evidence:** source-verified. `src/farmbench/engine/bees.ts:346` defines it; grep
  finds callers only in `tests/unit/engine/bees.test.ts`. Observation and
  `get_apiary_quality` use `splitGate(...).ready`
  (`src/farmbench/engine/observe-views.ts:3803`,
  `src/farmbench/tools/registry/foundation.ts:841`).
- **Why:** `lat.md/livestock.md` describes `deriveSplitReady` as reaching
  `ApiaryObservation`; the live readout uses a different gate, so the helper is
  advisory-only and the docs overstate it.
- **Fix:** make `splitGate` consume `deriveSplitReady` (single readiness authority) or
  delete `deriveSplitReady` and update `lat.md/livestock.md`; keep one positive test
  that observation readiness equals the gate.
- **Positive regression:** a colony satisfying the documented conditions reports
  `splitReady: true` from both the helper and the observation.
- **Negative regression:** a colony in withdrawal reports `splitReady: false` even with
  population and syrup.

## HNY-08 (Low): `labourRateCentsPerHour` read by handler but rejected by the generated schema

- **Evidence:** source-verified.
  `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:152` reads
  `labourRateCentsPerHour` for `repositionCost`. The generated `manage_bees` schema is
  the union of `input-schema-fallbacks.json#tools.manage_bees` and
  `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts`), neither of
  which contains that key, so a caller supplying it gets `VALIDATION_ERROR` at the
  boundary while the handler would have honoured it.
- **Why:** schema/handler drift; also a caller-controlled labour price read that
  contradicts the caller-trust policy used by `apiaryExtractionLabour`.
- **Fix:** stop reading the caller rate and use the loaded wage (or
  `labourRateCents` from catalog) in the reposition path; if the argument is kept,
  add it to the `manage_bees` fallback surface and echo it in the result.
- **Positive regression:** a reposition with a plan succeeds and its cost uses the
  loaded wage regardless of any caller price.
- **Negative regression:** supplying a caller price cannot lower the move cost.

## HNY-09 (Low): `sell_honey`/`sell`/`trade` actions fall through to `VALIDATION_ERROR`

- **Evidence:** source-verified. `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool`
  checks `honeyTradeBlocked` for `sell_honey`, `sell`, `trade`, and `harvest` with
  `sell: true`, then calls `manageBees`, whose core has no branch for those actions and
  returns `VALIDATION_ERROR { action }` when honey is not blocked.
- **Why:** a dead alias surface: the caller is told the hold state but the sale never
  happens; `harvest` with `sell: true` harvests without selling.
- **Fix:** remove the interception (sales go through `sell_product`) or route the
  aliases to the honey sale path; make `harvest sell:true` either sell the minted lot or
  reject the flag as `ignoredArgs`.
- **Positive regression:** `manage_bees action=sell_honey` either sells through the
  shared honey gate or fails with a specific `UNSUPPORTED_ACTION` naming `sell_product`.
- **Negative regression:** a held lot cannot be sold through any alias.

## Prior findings re-checked (resolved)

- **HNY-02 resolved:** extraction is read-only with `mintsLot: false` and
  `enablingTool: 'manage_bees action=harvest'`; harvest is Evening-gated.
- **HNY-03 resolved in current source:** `manageBeesCore` routes `grade`/`honey_grade`
  and `standing`/`buyer_standing` aliases.
- **HNY-04 resolved:** `choreCapacityBound`, `APIARY_CHORE_PHASE_CAP` and `maxColonies`
  are published.
- **HNY-05 resolved:** `settlementKind` is persisted and validated by
  `assertApiaryContracts`.
