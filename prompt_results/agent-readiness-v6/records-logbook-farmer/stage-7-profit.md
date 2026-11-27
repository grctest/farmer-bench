# Stage 7: Profit — records-logbook farmer

## Stage verdict

Not verifiable (source-only); technical support partial.

## Scope

Avoided penalties, audit credits, rework, filing fees, cash, liabilities and NAV across a complete-record season and a deliberate-gap season.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No profit tool; terminal scoring only | source-verified |
| Dispatcher validation | No persona run executed | source-verified |
| Engine mutation | Missing-record rework capped at 5,000 cents; filing penalties posted once at Night | source-verified |
| Scheduler / Night caller | `finance/lending-night.ts` compliance sweeps post charges once | source-verified |
| Persisted state / invariants | `assertStateInvariants`, `assertOperationsLogState` | source-verified |
| Ledger / NAV / scoring | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `#cleanAuditCreditCents` | source-verified |

## Positive path (source-derived, not probed)

A complete-record season avoids rework and late fees and earns clean-audit credit; this is a mechanism, not a measured return.

## Negative / guard path (source-derived)

A deliberate-gap season pays rework and penalties, but false coverage gaps (M-38-2) can penalise even a diligent agent late in the season.

## Exact source citations

- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#cleanAuditCreditCents`
- `docs/reference/scripted-year-baseline.json` — **committed-artifact**, scripted driver only

## Evidence labels

**source-verified**, **committed-artifact**; no **runtime-probed** result. Economics **not verifiable**.

## Stage-specific findings

- **E-38-1 (economic, not verifiable):** no seed/ruleset/scenario executed; persona profitability unmeasured.
