# Findings and fixes — FSA insolvency-recovery farmer

Re-derived from current source at commit `b170effb` (2026-11-28). No earlier v6 folder existed for this persona; there are no prior finding IDs to re-status. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| FSA-01 | Medium | 2/3/4 | `insolvencyRecovery`, `liquidationPriority`, `debtDischarge` and `terminalSettlementPayout` have no provider-visible tool. They are called only by `season/attempt.ts#terminalSettlementPosting`, gated to `basis === 'forced'`. The only FSA tool is advisory `get_fsa_payment` (registry/finance.ts:1244). An agent cannot observe priority/recovery/discharge before or at insolvency, so the narrow strategy is a harness outcome, not an agent-operable loop. | src/farmbench/engine/fsa.ts#insolvencyRecovery:222, #liquidationPriority:177, #debtDischarge:192; src/farmbench/engine/scoring.ts#terminalSettlementPayout:1336; src/farmbench/season/attempt.ts:158; src/farmbench/tools/registry/finance.ts:1244 | source-verified | Add a read-only `get_insolvency_status` tool that wraps `bankruptcyReason` + `terminalSettlementPayout` (forced basis) and returns `liquidationOrder`, `recoveredCents`, `dischargedCents`, `remainingDebtCents`; keep it advisory and unchanged when solvent so golden/holding runs stay byte-identical. | Drive a run to insolvency, call `get_insolvency_status`; assert the returned priority/recovery/discharge equals the harness `TerminalSettlement.insolvency` values. | Call `get_insolvency_status` in a solvent run; assert a neutral readout (`insolvent:false`, zero recovery) and no state mutation or hash change. |

## Re-statused claims

- No prior v6 deliverables existed for this persona; no claim removed as resolved. All four named symbols were re-opened directly in current source.

## Design mismatch (not a finding)

- The prompt expects `liquidationPriority` to order secured / FSA / unsecured creditors. Current source and `lat.md/information-programs.md#Insolvency and support` order asset classes (cash, equipment, land, livestock, inventory). This is documented behavior, not a source defect; no fix is proposed.

## Now-fixed items

- None established in this run.
