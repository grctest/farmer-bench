# Stage 6 — Reputation and collections

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

Trace completed sales/defaults into `recordSaleReputation`/`recordDefaultReputation`, price/terms multipliers, scheduled collections, appeals, and `get_reputation`; verify reputation affects live settlement rather than only a readout.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (collections/appeals), `src/farmbench/tools/registry/finance.ts#financeToolEntries` | registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `buyer`, `evidence`, `appealDay` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | advanced/finance invokes | record and read reputation |
| Engine mutation | `src/farmbench/engine/reputation.ts#recordSaleReputation`, `#recordDefaultReputation`, `#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | score updates feed price/terms |
| Scheduler / Night caller | Night forward settlement and market lifecycle | scheduled collections settle |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` | reputation scores bounded |
| Observation | `get_reputation` | score visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | receivables/collections posted once |

## Positive path

Completed deliveries call `recordSaleReputation`; defaults call `recordDefaultReputation`. The score changes `reputationPriceMultiplier` and `reputationTermsMultiplier`, which are consumed by live forward settlement and negotiation terms, so reputation affects cash rather than only display.

## Negative / guard path

Appeals require evidence and are bounded by day; repeated defaults reduce terms but cannot mint receivables. Unknown buyers return validation codes.

## Findings

No stage-specific finding.
