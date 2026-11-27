# Stage 7: Profit — intercrop-grazing-farmer

## Stage verdict

Not verifiable (source-only).

## Scope

Reconciling companion seed, grazing labour, feed value, manure/N return, competition, termination timing, yield and NAV across repeated cycles and a year boundary, with technical support reported separately from economic viability.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Seed cost | Debited on `plantIntercrop` from `seedCostCentsPerAcre` × acres | source-verified |
| Grazing cost | Debited on `grazeCoverCrop` from consumed forage | source-verified |
| Benefit variables | Feed reserve, manure N, residue and quality factor are persisted and consumed by Night/settlement | source-verified |
| Competition window | `intercropFactor` affects crop quality only for age ≤ 60 days | source-verified |
| Termination benefit | N credit/residue are written by `terminateIntercrop`, but unreachable on companion-only fields (**C-60-1**) | source-verified |
| Ledger / NAV | `postLedgerEntry`, `scoreFarmRun`, `computeNav` are the single posting and valuation authorities | source-verified |
| Durability | Invariants and year-aware timestamps are structural; no repeated-cycle run was executed | source-verified |
| Persona counterfactual | No companion-grazing lens in the published lens harness; generic reference baseline is dated evidence | committed-artifact |
| Seed/ruleset/horizon | Intended seed 1, `standard`, 365 days; no run performed | source-verified |

## Positive path (proposed, not run)

A fixed-seed repeated plant–graze–terminate cycle would post all costs once and raise NAV through feed, N and yield.

## Negative / guard path

Rejections are non-destructive in source. No evidence establishes that the cycle completes: the unreachable termination gate alone prevents a full loop. Neither seed 1 nor the generic reference year proves this persona's margin.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#scoreFarmRun#computeNav
- src/farmbench/engine/state/invariants.ts#assertStateInvariants
- src/farmbench/runner/scenario-library.ts#runLensCounterfactual

## Evidence labels

**source-verified** for wiring; **committed-artifact** for the reference baseline. No **runtime-probed** claim and no profitability conclusion.
