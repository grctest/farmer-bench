# Stage 11 — Ledger, NAV and settlement — tile drainage system

**Verdict: Partially functional.** Irrigation, install and repair post integer litres/cents once, and a denied irrigation posts no cash. Water rights have a NAV bucket, but installed tile capital has none: the 95,000¢/acre debit to the `structures` ledger account never becomes a `state.structures` entry or a drainage NAV value, so installing tile permanently lowers measured net worth (TD-01). Evidence class: **source-verified**.

## Complete trace

- **Public tool/action + exact schema:** `irrigate_field` (order 15.1), `winterise_irrigation` (15.15), `manage_water_ops` (105.1), `install_tile` (19), `repair_tile` (60.02), `get_nav_breakdown` (`observability.ts`, order 6.6).
- **Registration & availability predicate:** each single-registered; `irrigate_field` passes `assertIrrigationOrderGates`; cash guards on install/repair.
- **Handler:** `field-work.ts#irrigate_field` → `createIrrigateWorkOrder` + shared order gate; `winterise_irrigation` → `createWinteriseIrrigationWorkOrder` (live completion in `registry-work-orders.ts`, `crop-completion.ts`); `manage_water_ops` frost arm → `armFrostProtection`; Night `advanceWaterOpsNight` resolves it via `frostProtectionOutcome` and `frostGuardActiveOn`.
- **Engine mutation:** `applyIrrigateCompletion` posts `utilities` debit / `cash` credit once when `costCents > 0`, updates `right.usedMl` by integer `volumeMl` and appends one `IRR-<order.id>` event; denied (burst/no-right) paths return state unchanged plus a notice. `advanceWaterOpsNight` uses `frostGuardActiveOn` so a stronger previous-night guard is not overwritten.
- **Scheduler/Night caller:** work-order settlement (`crop-completion.ts:1770-1773`), Night automation (`labor-system.ts#runNightDomainPasses` → `advanceWaterOpsNight`), Night drainage maintenance (`runNightAutomations` → `advanceDrainageNight`).
- **Persisted state & invariants:** ledger balanced, `cashCents === accountBalanceCents(ledger,'cash')` (`invariants.ts:247/1235`), `water.rights[].usedMl`, `field.soil.waterMm`; NAV breakdown reconciles (`scoring.ts#reconcileNavBreakdown`).
- **Observation/alert:** `get_nav_breakdown`, `get_cash_flow_statement`, irrigation event notices/clamp/overapplication, `DRAINAGE_MAINTENANCE`.
- **Ledger/NAV settlement:** one posting per completed action; **NAV**: `scoring.ts:790-796` structures = `state.structures[]` + `infrastructureAssetNavValueCents` + `manureFacilityNavValueCents`; `waterRights` bucket exists (`:818`) but **no drainage/tile field or producer exists anywhere in `scoring.ts`** (grep for `drainage|tile|waterway` → no matches).
- **Exact source symbols:** `water-rights.ts#applyIrrigateCompletion#irrigationVolumeLitres#irrigationEnergyCostCents#frostGuardActiveOn`, `water-operations.ts#advanceWaterOpsNight`, `ledger.ts#postLedgerEntry#accountBalanceCents`, `scoring.ts#computeNav#computeDetailedNav#waterRightCapitalCents`, `invariants.ts#assertSummaryInvariants`, `season/attempt.ts#terminalSettlementPosting`.

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | Ledger/NAV tools registered | source-verified |
| Reachable | Pass | No hidden prerequisites for reads; settlement reachable via work orders | source-verified |
| Executed | Pass | One `postLedgerEntry` per success; denied irrigation posts nothing | source-verified |
| Effective | Pass | Rights usage and cash/ledger actually change; `PIPE_BURST_ACTIVE` blocks before accounting | source-verified |
| Observable and recoverable | Pass | Nav breakdown, cash flow, notices with enabling tools | source-verified |
| Settled and durable | **Partial** | Cash/ledger invariants hold, but tile capital is expensed with no offsetting asset — NAV understates the farm after install (TD-01) | source-verified |
| Repeatable and economical | **Partial** | Blowout repair re-debits structures with no asset write-up; no tile NAV bucket to write down (TD-01) | source-verified |

## Findings at this stage

- TD-01 (High) — installed tile capital absent from NAV; 95,000¢/acre permanently reduces net worth with no asset credit.

## Resolved since prior audit

- Water rights already have a NAV bucket (`waterRights`), so the gap is tile-specific; `applyWinteriseCompletion` has live callers (doc drift refuted). Both source-verified.
