# Stage 7: Profit — colostrum-and-neonatal farmer

## Stage verdict

Not verifiable from source (no fixed-seed 365-day persona run), with Medium CN-D for the unpriced intervention.

## Scope

Compare timely, missed, poisoned and unassisted births through surviving productive head, treatment cost, withdrawals, cash and NAV.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Treatment cost fields exist elsewhere; colostrum has none | source-verified |
| Reachable | Colostrum/copper/assist paths live | source-verified |
| Executed | Survival and withdrawal mutations wired | source-verified |
| Effective | Sale/NAV consume persisted survival and withdrawal state | source-verified |
| Observable | Status/alerts disclose state | source-verified |
| Settled | `postLedgerEntry`, `scoreFarmRun`, invariants live | source-verified |
| Repeatable | No neonatal lens | source-verified / not re-probed |

## Positive path (proposed, not executed)

A timely-care arm shows a positive surviving-head/NAV delta over a missed-care control on a profitable fixed seed.

## Negative / guard path

**CN-D:** colostrum feeding has no debit, so its margin is overstated; **CN-G:** no counterfactual. Reference baseline is **committed-artifact** only.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun
- src/farmbench/engine/state/invariants.ts#assertStateInvariants; src/farmbench/engine/state/invariants-extra.ts#assertExpansionState
- docs/reference/scripted-year-baseline.json (committed-artifact)

## Evidence labels

Wiring **source-verified**; economics **not verifiable**; no **runtime-probed** claim.

## Stage-specific findings

- **CN-D (Medium):** unpriced colostrum intervention.
- **CN-G (Low):** no counterfactual.
