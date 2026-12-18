# Stage 11 — Profit, invariants and repeatability

**Result: not verifiable** (technical structure source-verified; economics not runtime-probed). Evidence class: **source-verified** for structure, **not re-probed** for runtime.

Per the operator constraint, no fixed-seed dispatcher probe, test run, provider call or season execution was performed. A source-only audit may establish structure or impossibility, but cannot claim runtime success or profitability.

## Gate matrix

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `scoreFarmRun`, `computeNav`, `assertStateInvariants`, `runTick`, `buildObservation` exported and wired. |
| Reachable | Pass | `facade.ts#endPhase` → `runTick` → invariant hub on night close; `scoreFarmRun` at run close. |
| Executed | Pass (static) | All named callers present in source; no runtime confirmation. |
| Effective | Pass (static) | Blight loss persists into lot grade/value and NAV inventory; treatment charge posts to cash and NAV cash. |
| Observable/recoverable | Pass (static) | NAV breakdown, cash flow, harvest summaries, pest alerts observable. |
| Settled/durable | Pass (static) | Invariants run at night close and on snapshot reads; year-boundary resistance carry confirmed statically. |
| Repeatable/economical | Not verifiable | No 365-day blight season executed; no paired careful-vs-control run; no second-season replay. |

## Evidence matrix

| Claim | Exact symbol / location | Evidence class |
|---|---|---|
| Deterministic tick and invariant choke point | `tick.ts#runTick` (`:83–120`): advances clock, runs systems in `CANONICAL_SYSTEM_ORDER`, always `assertSummaryInvariants`, then `assertStateInvariants` when `options.validate` (default true); `facade.ts#endPhase` narrows to night-close cadence (`lat.md/simulation.md#Tick ordering`) | source-verified |
| Blight pressure bounded by invariants | `state/invariants-sensing-marketing-water.ts#153` requires `blightPressure ∈ [0,1]` | source-verified |
| Resistance re-derived by invariant hub | `state/invariants.ts#714` uses `fieldMoaResistance(state.workOrders, field.id)` | source-verified |
| Ledger/cash reconciliation | `state/invariants.ts#247`, `#1235`, `#1646`: `accountBalanceCents(ledger,'cash') === finance.cashCents`, safe integer | source-verified |
| Year-boundary persistence | `agronomy.ts#priorYearSpraysByMode` (`:628`) retains per-mode resistance across years and resets only the streak; `beneficials.ts#isActiveBeneficialRelease` winter-kills records at year rollover; `crop-quality.ts#potatoBlightPressure` raises pressure with `priorPotatoSeasons` | source-verified |
| NAV includes lots and cash | `scoring.ts#NavBreakdown` (`:65–68`), `#computeNav` (`:1291` `scoreFarmRun`), `forcedLiquidationNav` haircuts; `lat.md/scoring.md#NAV and outcomes` | source-verified / committed-artifact |
| Sale cash authority | `market-sale-paths.ts#settledLotPriceCents` (`:476`) lower of quote and booked value; `terminalSettlementPayout` only on forced basis (`lat.md/scoring.md#Optional NAV buckets`) | source-verified |
| No blight economics lens | `lat.md/scoring.md#Evidence and counterfactual lanes` documents 24 persona lenses on seed 3 for other mechanics; no potato-blight lane found in `runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES` (searched) | source-verified (absence) |
| Persona seed/ruleset identity | `run-config.ts#resolveRunConfig` always `realism_v1`; `SPATIAL_DEFAULTS` fixed; catalog committed hashes in manifests (`lat.md/architecture.md#Rulesets and comparability`) | committed-artifact |

## Source-derived reconciliation (arithmetic only; not a runtime result)

- Potato catalog value: `550 cwt/ac × 1,200¢/cwt = 660,000¢/acre` (`catalog/data/crops/potato.json:59–68`).
- Advertised economic threshold from `economicThresholdPressure(660000, 0.5, 4200, 0.7)` = `4200 / (660000 × 0.5 × 0.7) ≈ 0.018` (1.8% pressure). The alert path without catalog uses 100,000¢/acre → ≈0.12 (12%).
- Harvest value floor from `potatoBlightTimingAdjustment` at p≥0.55 with a missed window = 0.6 → up to 40% value loss on the lot; daily `potatoBlightQuality` floor 0.4 compounds into cumulative quality. The 0.5 profile max loss and the realised 0.4 lot floor are different mechanics, not a contradiction.
- These computations prove the gates are expressible; they do **not** prove a dispatcher run reaches them.

## Complete trace

- **Public tool / action and schema:** clock tools `end_phase`/`end_day`/`reflect`, `get_nav_breakdown`, `get_cash_flow_statement`, `get_balance_sheet`, `get_inventory`, `get_work_orders` — all single registered entries with closed schemas.
- **Registration and availability predicate:** `availableToolsForState` phase gate; `get_nav_breakdown` etc. phase `*`; no extra prerequisites.
- **Handler / engine mutation:** `endPhase` → `runTick` advances all 16 systems; NAV is a read (`computeNav`), not a handler mutation; `terminalSettlementPosting` posts only on forced basis.
- **Scheduler/Night caller:** invariant hub at night close; `finance-night` passes in fixed order; auxiliary settlements (inventory carry, strip trials) precede the covenant tail.
- **Persisted state / invariants:** `assertStateInvariants` (`invariants.ts#127`) with domain-split checks; `assertSummaryInvariants` every tick; snapshot reads re-check.
- **Observation / alert:** `buildObservation` is the final reporting pass; harvest summaries and NAV breakdown are public reads.
- **Ledger / NAV settlement:** one cash authority (ledger), one lot-mint choke, score has both holding and forced bases.
- **Exact source symbols:** `tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `facade.ts#endPhase`; `state/invariants.ts#assertStateInvariants`; `state/invariants-sensing-marketing-water.ts` blight bound; `scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`; `runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES`.

## Resolved since prior audit

Prior report marked stage 11 "P not verified" with no structural evidence. Current source confirms the static scaffolding (tick order, invariant coverage, year-boundary resistance, NAV inclusion) while keeping the honest "not verifiable" result for economics.

## Findings

PLB-04 (Low) — add a fixed-seed paired lens. No claim of profitability or terminal-state success is made.
