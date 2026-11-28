# Stage 7: Profit — beneficial-insects-farmer

## Stage verdict

Not verifiable from source (no fixed-seed 365-day persona run).

## Scope

Compare timely, mistimed, repeated and omitted releases through yield, crop sale gates, cash, inventory and NAV over the fixed-seed horizon.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Release cost and quality factors published | source-verified |
| Reachable | Purchase and quality paths live | source-verified |
| Executed | Cash debit and suppression effects wired | source-verified |
| Effective | Quality/yield/sale gates consume persisted release state | source-verified |
| Observable | Status and observation disclose factors | source-verified |
| Settled | `postLedgerEntry`, `scoreFarmRun`, invariants live | source-verified |
| Repeatable | Bounded records; no measured season run | source-verified / not re-probed |

## Positive path (proposed, not executed)

A timely release arm shows a positive NAV delta over an omitted-release control on a profitable fixed seed.

## Negative / guard path

**M-61-1** can overstate suppression measurement; **L-61-2** can overstate under-cover persistence. No persona profitability is claimed; the reference baseline is **committed-artifact** only.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun
- src/farmbench/runner/scenario-library.ts#runLensCounterfactual; docs/reference/scripted-year-baseline.json (committed-artifact)

## Evidence labels

Wiring **source-verified**; economics **not verifiable**; no **runtime-probed** claim.
