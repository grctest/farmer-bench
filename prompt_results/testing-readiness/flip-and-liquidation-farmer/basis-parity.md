# Path 3 — Basis parity

**Verdict: GUARDED. Both bases travel together through one NAV fold; there is no hidden uplift path.**

## Intent

`lat.md/scoring.md#NAV and outcomes` (lines 11-13) says scores always carry both holding and forced-liquidation bases so snapshots, drivers, and leaderboards cannot silently disagree. `lat.md/design-decisions.md#Gameability resistance` (line 63) says `scoreFarmRun` "always carries both bases". `lat.md/design-decisions.md#Immutable state` (lines 31-33) says `navSnapshot` reports `navBasis` (`forced` when bankrupt, otherwise `holding`).

## Reality (source-verified)

- `src/farmbench/engine/scoring.ts:886-890` — `DualBasisNav { holding, forced }`; `:852-872` — `FarmScoreBreakdown` declares `openingBases?` and `terminalBases?` with the comment "Never deleted: audit trail".
- `src/farmbench/engine/scoring.ts:981-993` — when `openingState === terminalState` the two folds are computed once and reused; otherwise four folds are computed (`openingHolding`, `openingForced`, `terminalHolding`, `terminalForced`) from the same `openingState` as the environmental-quality reference. `:1005-1006` emits both pairs unconditionally.
- `src/farmbench/engine/scoring.ts:747-754` (`navCore`) is the single assembly point; `computeNav` (`:757-763`) uses `RAW_HAIRCUTS`, `forcedLiquidationBreakdown` (`:1013-1019`) uses `FORCED_LIQUIDATION_HAIRCUTS`. There is no second NAV implementation in `state/nav.ts`: `navFor` (`:29-35`) delegates to those two functions, and `assessNavAcrossStates` (`:48-62`) delegates to `scoreFarmRun`.
- `src/farmbench/engine/scoring.ts:1065-1094` — `reconcileNavBreakdown` / `assertNavBreakdownReconciles` check `total === assets - liabilities`; audit buckets (`infrastructureAssetNavCents`, `manureFacilityNavCents`, `complianceLiabilityNavCents`) are intentionally excluded from totals at `:735-739` so no double count can inflate either basis.
- Opening is always the holding mark (`:982`, comment `:965-966`), so a comparison run cannot be gamed by choosing a forced opening basis.

## Observed effect

No hidden uplift was found by inspection: the same `collectRawSums` output (`scoring.ts:535-646`) feeds both bases, and the only difference is one haircut table. The forced total cannot exceed the holding total for non-negative buckets except where a factor of 1 is an explicit audit decision; the proof helper at `:1402-1418` would verify that but is unwired (see [margin-rule.md](margin-rule.md)).

## Classification

| Check | Class |
|---|---|
| Both bases always emitted | guarded |
| Single fold / single price authority | guarded |
| Forced ≤ holding proof in live path | not invoked (static helper exists only) |

**Runtime probe:** not run.
