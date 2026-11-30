# Stage 7 — Profit and repeatability (species-chore steward)

**Stage verdict: Not verifiable.** Source confirms chore costs and care/health effects settle through ledger and NAV, but no persona probe was run and no counterfactual exists.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Chore labour/cash postings, health/NAV effect | `postLedgerEntry:141`, `scoreFarmRun:968`, `livestockNavValueCents` | source-verified | pass (mechanics) |
| Bounded stamps, safe-integer eggs/head, same-tick guard | `assertStateInvariants:115`, `performSpeciesChore:197-203` | source-verified | pass |
| Persona counterfactual | none for species chores in committed lens set | committed-artifact | not established |

## Complete trace

- **Public tools / registration / handlers:** all chore/predation tools above.
- **Engine → Night → settlement:** `advanceSpeciesChoresNight:535`, `advancePredationNight:595`, `postLedgerEntry:141`.
- **Persisted state / invariants:** care stamps, litter/egg state, `assertStateInvariants:115`.
- **Observation / alerts:** due chores and effects.
- **Ledger / NAV:** `scoreFarmRun:968`.
- **Repeatability:** not runtime-probed.

Economic viability is reported separately from technical support and is **Not verifiable** by this audit. Technical support is Partial because F1–F3 denote advertised effects without live consumers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F3 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`.
Changed files: `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/tools/registry/species-husbandry.ts`. Historical stage analysis above is retained; no runtime probe was run.
