# Stage 7: Profit — beneficial-insects-farmer

## Stage verdict

Not verifiable (source-only).

## Scope

Comparing timely, mistimed, repeated and omitted releases through yield, crop sale gates, cash, inventory and NAV over the fixed-seed 365-day horizon, reported separately from technical support.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Spend | `releaseBeneficials` posts per-acre cost once and may consume one lot | source-verified |
| Benefit channel | Reduced pest damage flows through `fieldPestQuality` to yield and crop value | source-verified |
| Sale gates | Crop sale outlets consume persisted quality/lots | source-verified |
| Durability | Active-only caps and unique ids support repeat cycles structurally | source-verified |
| Ledger / NAV | `postLedgerEntry`, `scoreFarmRun`, `computeNav` are the posting/valuation authorities | source-verified |
| Persona counterfactual | No beneficial-release lens is published; the reference-year baseline is dated evidence | committed-artifact |
| Seed/ruleset/horizon | Intended seed 1, `standard`, 365 days; no run performed | source-verified |

## Positive path (proposed, not run)

A timely, crop-compatible release on a pressured field would raise yield more than its cost; a mistimed release would not.

## Negative / guard path

An omitted release stays neutral. No run measured any arm; seed 1 or generic reference profitability does not establish this persona's margin.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#scoreFarmRun#computeNav
- src/farmbench/runner/scenario-library.ts#runLensCounterfactual

## Evidence labels

**source-verified** wiring; **committed-artifact** baseline. No **runtime-probed** claim and no profitability conclusion.
