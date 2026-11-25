# Stage 6 — Monetization, exit, and NAV

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

Reconcile every revenue path, `retire_enterprise`, structures, decommission/disposal proceeds, obligations, and both NAV bases; verify land-enterprise cash/receivables are not double-counted.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` order 137 (`retire_enterprise`) | `markets`, `M/A/E`, one registration |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `enterpriseId/target/enterprise/id` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | string typing |
| Handler | `retire_enterprise` invoke in `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` | targets livestock/apiary/energy/digester |
| Engine mutation | `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents`, `#diversifiedDecommissionLiabilityCents`, `src/farmbench/engine/agronomy.ts#createAgronomySystem` | removes assets, pays payable/cash, clears energyUse |
| Scheduler / Night caller | manual retirement | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState` | cleared collections remain valid |
| Observation | `get_enterprise_status` | post-retirement collections empty |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`, `src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket`, `src/farmbench/engine/ledger.ts#postLedgerEntry` | accounts_payable and structures are NAV inputs |

## Positive path

`retire_enterprise target=digester` realizes `diversifiedDisposalProceedsCents` from structure condition and posts cash. `target=energy` removes structures, clears `energyUse`, pays the decommission payable up to available cash, and reports `unpaidDecommissionCents`. NAV reads structures via `computeDetailedNav` and liabilities from `accounts_payable`, so the land-enterprise annual payment enters once (cash), not cash plus receivables.

## Negative / guard path

`NOT_FOUND` for absent targets and `VALIDATION_ERROR` with `validTargets` for unknown targets; repeated retirement returns `NOT_FOUND` and posts nothing.

## Findings

- **F18-01 (Medium):** when cash is short, `retire_enterprise target=energy` clears `energySites` while `diversifiedDecommissionLiabilityCents` drops to zero even though `accounts_payable` still carries the unpaid balance; the state readout diverges from the ledger. Fix: retain the unpaid liability in state until the payable is cleared, or derive the readout from the ledger balance.
