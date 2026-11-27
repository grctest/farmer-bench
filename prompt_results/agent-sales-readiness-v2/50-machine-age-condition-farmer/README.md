# Machine-age-condition farmer — agentic readiness audit (v2)

**Lens.** Hours proxy for age and stable full-condition value; check whether repairs compound NAV. Excludes auction noise and field operations except where age/condition changes value.

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## Verdict

**Ready with a minor observability gap (source-verified).** `machineAgeYears`/`machineAgeYearsAt`, `fullConditionValueCents`, `USED_MACHINE_CONDITION` and `AUCTION_AGE_DEPRECIATION_PER_YEAR` all have live settlement/valuation callers. Repairs write condition and recompute `resaleValueCents` from a stable basis, and `collectRawSums` sums that live field — so repairs do compound NAV. Only age/full-condition inputs are missing from the pre-sale observation.

## Grounding

Non-test docs: root `README.md`, `lat.md/machinery-labor.md#Machinery wear`, `lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/validity.md#Exploits, metamorphic, and counterfactual`, `lat.md/tool-catalog.md#Machinery and labor`, `lat.md/simulation.md#Determinism`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Quote/book visible; age/basis omitted. |
| 2. Age proxy | [stage-2-age-proxy.md](stage-2-age-proxy.md) | Hours/date-derived age used in valuation and auction. |
| 3. Depreciation | [stage-3-depreciation.md](stage-3-depreciation.md) | Age reduces realized hammer and resale. |
| 4. Condition baseline | [stage-4-condition-baseline.md](stage-4-condition-baseline.md) | `fullConditionValueCents` basis stable across writes. |
| 5. Repair effect | [stage-5-repair-effect.md](stage-5-repair-effect.md) | Repairs improve condition and live resale. |
| 6. NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) | Machinery bucket uses live resale, not purchase cost. |
| 7. Sale settlement | [stage-7-sale-settlement.md](stage-7-sale-settlement.md) | Engine quote authoritative, caller price rejected. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Source-verified; no probe. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01..F-03. |

## Cross-cutting source facts

- `src/farmbench/engine/machinery.ts`: `fullConditionValueCents:395`, `resaleValueAtCondition:400`, `withRecomputedResale:453`, `realisticResaleValueCents:477`, `USED_MACHINE_CONDITION:512`, `AUCTION_AGE_DEPRECIATION_PER_YEAR:1441`, `machineAgeYears:1450`, `machineAgeYearsAt:1465`, `auctionRealisedGrossCents:1560`.
- `src/farmbench/engine/scoring.ts:535-552` `collectRawSums`; `src/farmbench/validity/gates.ts:188` `evaluateValidityGates` (publication gate, not a valuation gate).
