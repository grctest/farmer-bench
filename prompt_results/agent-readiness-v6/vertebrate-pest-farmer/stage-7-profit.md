# Stage 7: Profit — vertebrate-pest-farmer

## Stage verdict

Not verifiable from source (no fixed-seed 365-day persona run).

## Scope

Compare protected and unprotected fields through yield, crop sale gates, cash and NAV over the fixed-seed horizon, including repeat scouting and re-installation.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Fees, control costs and quality factors published | source-verified |
| Reachable | Scout/install cash paths live | source-verified |
| Executed | Costs debit and quality effects wired | source-verified |
| Effective | Yield/sale gates consume persisted control/pressure state | source-verified |
| Observable | Status and alerts disclose state | source-verified |
| Settled | `postLedgerEntry`, `scoreFarmRun`, invariants live | source-verified |
| Repeatable | Bounded dated records; no measured season | source-verified / not re-probed |

## Positive path (proposed, not executed)

A protected-field arm shows a positive yield/NAV delta over an unprotected control on a profitable fixed seed.

## Negative / guard path

**M-62-1** means even an unprotected-but-scouted field takes hidden damage, complicating the counterfactual. No persona profitability claimed; reference baseline is **committed-artifact** only.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun
- src/farmbench/runner/scenario-library.ts#runLensCounterfactual; docs/reference/scripted-year-baseline.json (committed-artifact)

## Evidence labels

Wiring **source-verified**; economics **not verifiable**; no **runtime-probed** claim.
