# Stage 12 — Failure modes and recovery

**Stage verdict: Fully functional.** Evidence: source-verified (no runtime probe).

## Guard matrix (each forced path)

| Guard | Rejection code / behavior | Enabling tool | Non-destructive? | Source |
|---|---|---|---|---|
| 42-day lead not cleared (arrival after year) | `LEAD_TIME_EXCEEDS_HORIZON` (buy & lease) | `buy_machine`/`lease_machine` | yes, before cash | `machinery.ts:970–985,1766–1780` |
| Arrival past lifting window | `OUTSIDE_LIFTING_WINDOW` + `availableDay`/`window` | `end_day` | yes, before cash | `machinery.ts#liftingWindowRefusal` |
| Wrong crop scope at activation | `IMPLEMENT_INCOMPATIBLE` + reason | `configure_machine` | yes, before work | `registry-work-order-activation.ts:1355–1460` |
| No co-op contract | ⚠ 0.8 fallback, no refusal | `sign_marketing_contract` (alert) | yes | `timing-curves.ts#contractSettlementMode` → BEET-AUD-01 |
| Full clamp | ⚠ bushel-only `BIN_FULL`; weight clamp not gated at lift | `sell_grain`/`build_structure` | yes for bushel lots | `crop-completion-harvest.ts:680–737` → BEET-AUD-02 |
| Clamp beyond 30 days / no frost protection | `CLAMP_HOLD_EXCEEDED` / `ROOT_FROST_EXPOSURE` + quality decay | `deliver_to_coop` | non-destructive notice; decay is intended | `observe.ts:503–515`, `crop-quality.ts#applyRootFrostExposure` |
| Mud / frost / untrafficable | wear multipliers; `FROZEN_GROUND` pause | `get_field_status` | yes, order requeued | `machinery-system.ts:626–637` |
| Unqualified operator | `TIER_NOT_QUALIFIED` / scheduler capacity queue | `manage_workforce action:certify` | yes | `equipment-acquisition.ts#machineTierAllowedFor` |
| Dry tank | `pauseWorkOrder('machine refuel — tank dry')` | `refuel_machine` | yes, tank at reserve floor | `machinery-system.ts:588–600` |
| Grounded machine | `MACHINE_GROUNDED` pause + code | `repair_machine`/`schedule_maintenance` | yes | `machinery-system.ts:638–649` |
| Overdue service | `SERVICE_DUE` → Night `MAINTENANCE_DEFERRED` if cash short | `schedule_maintenance` | yes, no partial posting | `machinery-system.ts#runScheduledMaintenance` |
| Cold start / laid-up | `coldStartRiskPct`, `MACHINE_LAID_UP` on work | `unlay_machine`/winter diesel | yes | `machinery.ts#coldStartFailureRisk`, activation 1331–1341 |
| Rejected quote (repair/sale) | specific codes, no ledger/asset change | as named in code | yes | `machinery-repair.ts`, `machinery.ts#sell_machine` |

**Invariants.** `assertStateInvariants` (`engine/state/invariants.ts`) runs on post-invoke state from `runner/dispatcher.ts:1620` after every call, covering unique IDs, finance/ledger, store/graded lots, work orders, machine install seam, calibration and extended seams (resolved since prior audit). Every guard above returns the original `state` (or a state with only a notice/requeue), so no path mints cash, duplicates the asset, half-applies a lift or strands a queued order according to the source-level trace.

**Caveat.** No fixed-seed dispatcher probe was run; these are source-verified guard paths, not runtime-probed outcomes. The two soft gates (contract fallback, full clamp) are the only places where the prompt's "explicitly refused" expectation is not met — both are carried as findings, not hidden failures.

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `runner/dispatcher.ts:1620` + `state/invariants.ts#assertStateInvariants` | invariants after every invoke | source-verified |
| `machinery.ts#buy_machine/#lease_machine/#sell_machine` guard blocks | pre-cash refusals | source-verified |
| `registry-work-order-activation.ts:1320–1501` | activation guards + enabling tools | source-verified |
| `machinery-system.ts#createMachinerySystem` | pause/wear/fuel/ground notices | source-verified |
| `crop-completion-harvest.ts#applyHarvestCompletion` | BIN_FULL requeue | source-verified |

## Findings

None new; cross-references BEET-AUD-01/02 for the two soft gates. All other guards fail safely with disclosed next tools.
