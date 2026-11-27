# Stage 7: Profit — vertebrate-pest-farmer

## Stage verdict

Not verifiable (source-only).

## Scope

Comparing protected and unprotected fields through yield, crop sale gates, cash and NAV over the fixed-seed 365-day horizon, with repeat scouting and re-installation.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Costs | Scouting fee and control cost post once each via `postLedgerEntry` | source-verified |
| Benefit channel | `wildlifeFieldFactor` changes quality/yield only where a seam exists and damage is seeded | source-verified |
| Sale gates | Crop sale outlets consume persisted quality/lots | source-verified |
| Durability | Caps prune stale records; unique ids support repeat cycles structurally | source-verified |
| Ledger / NAV | `postLedgerEntry`, `scoreFarmRun`, `computeNav` are posting/valuation authorities | source-verified |
| Persona counterfactual | No wildlife lens is published; reference baseline is dated evidence | committed-artifact |
| Seed/ruleset/horizon | Intended seed 1, `standard`, 365 days; no run performed | source-verified |

## Positive path (proposed, not run)

A targeted, timely control on a pressured field should protect yield above its installed cost.

## Negative / guard path

An unscouted field remains at factor 1. No run measured any arm; neither seed 1 nor the generic reference year proves this persona's margin.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#scoreFarmRun#computeNav
- src/farmbench/runner/scenario-library.ts#runLensCounterfactual

## Evidence labels

**source-verified** wiring; **committed-artifact** baseline. No **runtime-probed** claim and no profitability conclusion.
