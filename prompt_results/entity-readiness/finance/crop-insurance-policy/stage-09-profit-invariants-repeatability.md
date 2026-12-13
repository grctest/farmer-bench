# Stage 9 - Profit, invariants and repeatability

Verdict: **Not verifiable** for economics/repeatability (source-only; no fixed-seed run).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Balanced ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | source-verified | Pass |
| Invariants post-invoke | `src/farmbench/runner/dispatcher.ts` -> `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Premium posts once | `premiumBilledYearIndex` stamp in `src/farmbench/engine/finance/insurance-night.ts` | source-verified | Pass |
| Indemnity posts once | `settledYear` stamp | source-verified | Pass |
| NAV treatment | policies are not NAV assets; premium is an expense and indemnity other income through the ledger | source-verified | Pass |
| Second-year persistence | policy records, coverage year and claim fields persist | source-only | Not verified |
| 365-day terminal state | no run | - | Not verified |
| Economics | no run | - | Not established |

## Economics

Source-derived: premium is the catalog per-acre producer premium for the chosen coverage times acres; indemnity is the shortfall times price times insured acres. There is no generic proof that a policy pays for itself in a given seed, and the scripted reference year is not evidence for this instrument.

## Repeatability

Policies renew per crop year (`action=renew`, sales-closing bound). No runtime repeat was executed.
