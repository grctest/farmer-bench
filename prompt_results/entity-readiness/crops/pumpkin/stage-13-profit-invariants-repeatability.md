# Stage 13 — Profit, invariants and repeatability

**Stage question:** Does a fixed-seed 365-day pumpkin year reconcile from seed, N, lime, protection, pollination contract, hand labour, freight and insurance through grading, receivables, inventory and NAV; does a second season honour the 2-year rotation and pathogen memory; and do guard paths fail safely?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | full tool surface |
| Reachable | PASS | source-verified | opening scenario has fields, cash, market |
| Executed | PARTIAL (source) | source-verified | one harvest→sale loop is wired; no run executed |
| Effective | PARTIAL | source-verified | many economic levers live; contract guidance contradiction |
| Observable & recoverable | PASS | source-verified | NAV/financial report tools |
| Settled & durable | PASS | source-verified | ledger posting and year-boundary persistence |
| Repeatable & economical | **NOT VERIFIABLE** | source-verified | no 365-day fixed-seed run; profitability unproven |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Tick runs the day/phase and Night passes | `src/farmbench/engine/tick.ts:87` (`runTick`) | source-verified | PASS |
| Observation is built from state | `src/farmbench/engine/observe.ts:2931` (`buildObservation`) | source-verified | PASS |
| Ledger posts double-entry | `src/farmbench/engine/ledger.ts:147` (`postLedgerEntry`) | source-verified | PASS |
| Scoring includes the run assets/liabilities | `src/farmbench/engine/scoring.ts:1028` (`scoreFarmRun`) | source-verified | PASS |
| Invariants assert on state | `src/farmbench/engine/state/invariants.ts:117` | source-verified | PASS |
| Pumpkin rotation is 2 years | `src/farmbench/engine/crop-quality.ts:1657` | source-verified | PASS |
| Pathogen memory is host-aware | `src/farmbench/engine/crop-quality.ts:1608-1630` (`rotationPathogenPressure`) | source-verified | PASS |
| Second-season durability | needs a run | — | NOT PROBED |
| Profitability | `catalog/data/crops/pumpkin.json` reference only | historical/committed-artifact | NOT ESTABLISHED |

## Trace

`end_day`/`runTick` → phase clock → agronomy + market + finance Night passes → stand/soil/inventory/ledger updates → `buildObservation` → `get_nav_breakdown`/financial report → `scoreFarmRun` at terminal → `assertStateInvariants` after each tick → persisted snapshot → next year.

## Source-verified specifics

- Pumpkin's 4¢/lb base price and 25,000 lb/ac yield ceiling are catalog reference values with `provenance` confidence `low` (`catalog/data/crops/pumpkin.json`).
- Rotation quality is a penalty band, not a hard prohibition (`refinedRotationQualityFactor`, clamped 0.72–1.05 per `lat.md/crops.md:57`).
- Guard paths that are source-proven: out-of-window harvest refusal, untrafficable planting, missing crew queue, sub-10 °C chilling grade, strict contract refusal.

## Gaps

- No fixed-seed 365-day run was performed, so terminal-state reachability, harness robustness and real second-season rotation durability are unproven. The verdict for this stage is therefore **NOT VERIFIABLE** for economics and **PARTIAL** for technical support.
- Because a pumpkin lot without a signed buyer is refused at sale while guidance advertises a fallback, a plausible agent policy ("harvest, then sell spot") can end in a refused lot. That is the main economic-risk finding carried from stage 10.
