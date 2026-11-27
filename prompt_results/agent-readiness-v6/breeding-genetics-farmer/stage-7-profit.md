# Stage 7 — Profit

## Stage verdict

Not verifiable. Protocol/AI/transfer costs, cull proceeds and genetics-adjusted sale quotes post cash in current source, but scoring has no genetics/gain bucket and no fixed-seed run establishes genetic-gain settlement within 365 days.

## Scope

Trace protocol/AI/transfer costs, gestation and calf crop, genetic value adjustments, cull proceeds, inventory/head changes, cash and NAV; test whether genetic gain can settle inside 365 days and separate one-year economics from multi-year potential.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Advanced reproduction / livestock sales / finance tool entries. | source-verified |
| Provider schema / fallback / aliases | Fallback schemas for repro/sale args. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Repro, husbandry and sale invokes. | source-verified |
| Engine mutation | `advanced-reproduction.ts#advanceReproductionNight`; `livestock-genetics.ts#geneticsBookValueAdjustment`; `livestock-breeding.ts#defaultCullPriceCentsPerHead`. | source-verified |
| Scheduler / Night caller | Night gestation/repro settlement passes. | source-verified |
| Persisted state / invariants | Genetics records, herd heads, cash; `assertStateInvariants`. | source-verified |
| Observation | `get_genetics`, `get_advanced_reproduction_status`. | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` — no genetics/gain bucket. | source-verified |

## Positive path

A completed AI/ET cycle produces a calf with parent-derived EPDs, a cull sale at a genetics-adjusted quote posts cash, and herd value rises.

## Negative / guard path

Failed protocols still cost fees; genetic gain does not enter NAV independently of sale cash, so the multi-year premise is not measured. No runtime comparison executed.

## Evidence labels

Committed artifacts report seed 1 unprofitable with flagged seeds verified bidirectionally; no genetics-specific band (committed-artifact / historical).

## Citations

`src/farmbench/engine/livestock-genetics.ts#geneticsBookValueAdjustment` (:525); `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## Stage findings

- **BG-14 — High (design) — not verifiable:** no genetics NAV bucket and no runtime proof of within-horizon genetic gain.
