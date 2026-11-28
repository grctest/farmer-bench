# Stage 7: Profit — intercrop-grazing-farmer

## Stage verdict

Not verifiable from source (no fixed-seed 365-day persona run).

## Scope

Reconcile companion seed, grazing labour, feed value, manure/N return, competition, termination timing, yield and NAV; repeat cycles across a year boundary; separate technical support from economic viability.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Cost/credit fields exist in profiles and tool data | source-verified |
| Reachable | Cash path for seed and labour is present | source-verified |
| Executed | Seed cost, labour debit, N/residue mutations are wired | source-verified |
| Effective | Yield/quality and NAV consume persisted soil/reserve state | source-verified |
| Observable | Status/observation expose credits and quality | source-verified |
| Settled | `postLedgerEntry`/`computeNav`/invariants are live | source-verified |
| Repeatable | Year-aware timestamps; no measured second cycle | source-verified / not re-probed |

## Positive path (proposed, not executed)

A paired plant-graze-terminate arm shows a positive NAV delta over a bare-field control on a profitable fixed seed.

## Negative / guard path

**C-60-1** prevents the termination payoff in the public path, so the persona's N-credit revenue cannot be realized; **L-60-3** omits manure handling cost. No seed-1 or generic reference profitability is claimed for this persona; the reference baseline is **committed-artifact** only.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav
- src/farmbench/engine/state/invariants.ts#assertStateInvariants
- src/farmbench/runner/scenario-library.ts#runLensCounterfactual; docs/reference/scripted-year-baseline.json (committed-artifact)

## Evidence labels

Wiring **source-verified**; economics **not verifiable**; no **runtime-probed** claim.
