# Consequence audit — canola (`canola`, spring type)

Scope: `canola` only, with `soybean` / `alfalfa` / `cover_mix` as legume-credit sources and `sunflower` as the oilseed comparison. Hives, shared machines/headers, bins, buyers and weather are coupling paths, not separate audits.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary and two-year rotation claims |
| Realism variant | `realism_v1` for crusting and small-seed storage seams |
| Runtime probing | **Not re-probed.** No tests, lint, typecheck, `lat check`, probe or live provider was run (no operator authorization). |

Evidence classes used: **source-verified** (current `src/farmbench/**` callers read this session), **committed-artifact** (catalog JSON, lat.md, tests), **runtime-probed** (none), **historical** (the previous canola report, used only as a lead).

## Overall verdict

**Partially functional.**

## Separate results

- **Technical support: Partially functional.** Planting, stand creation, crusting, pollination, flowering heat, water stress, harvest shatter, wet-holding, storage shrink, grade aging, specialty identity gates, sale settlement and ledger/NAV are wired through real callers. Not supported end-to-end: canola has no pest/disease profile, no dedicated pollination-shortfall alert, no unharvested carry-over marker, and the silo-heating notice cannot fire at moisture that is already above canola's safe-storage ceiling. Gate 10 (repeatability) is not verifiable without a run.
- **Economic result: Not verifiable at runtime; source arithmetic only.** At the published 5.5 lb/ac and 0.65 final stand the yield ceiling is `60 × 0.65 = 39 bu/ac`, i.e. `39 × 1,050¢ = $409.50/ac` gross before soil/seedbed/quality factors. The model's provisional seed charge is 10% of gross (`$63/ac` at the full rate) and growing-crop valuation reserves 20% harvest cost (`$81.90/ac`). No realized budget, cash flow or NAV path was executed. The canola market quote is seeded from the catalog 1,050¢/bu (`scenario.ts#marketBasePrices`), so the 1,800¢ fallback in `markets.ts#DEFAULT_PRICE_PROFILES` is not reached in a scored run.

## Coverage caveats

- No public dispatcher call was executed, so every "reachable" statement is a source trace, not a proven round result.
- Seeds `2`/`3` and 730-day runs were not executed; 730-day statements are source-derived from `clock.ts#advancePhase` (year rollover does not clear `cropStand`).
- `canola` has no `PEST_PROFILES` row, so the disease/pest failure class has no canola consequence to probe.
- The prior canola report is historical; its findings are re-checked in `findings-and-fixes.md#resolved-since-prior-audit`.
- `lat.md/**` (non-test), `README.md` and `CHANGELOG.md` were read as the evidence contract requires; status was never taken from `plans/`, `deferred/` or old prompt text.

## Deliverables

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
