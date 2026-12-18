# Stage 11: Failure modes and recovery

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Every failure below is reachable through a registered tool or the Night pass. |
| Reachable | PASS | Each gate has a state that triggers it (see table). |
| Executed | PASS | Handlers return before mutating state; the Night branch records and continues. |
| Effective | PASS | No failure path posts cash, mints inventory or changes the asset/herd. |
| Observable and recoverable | PARTIAL | Codes are specific and non-destructive, but several name no enabling tool, and one Night no-op has no reason at all. |
| Settled and durable | PASS | Original state is returned on refusal; the next call can retry. |
| Repeatable and economical | NOT VERIFIED | Economics are in stage 12. |

## Failure matrix

| Failure | Exact code on the wire | State change | Actionable path |
|---|---|---|---|
| Scale not met (< 40 target head) | `SCALE_NOT_MET` + `currentScale`, `minScale`, `scaleBasis`, `capitalCents` | none (returns before ledger) | Buy/raise livestock until the head gate passes. No `enablingTool` field. |
| Record cap (20 assets) | `RECORD_CAP_EXCEEDED` | none | `sell_automation` exists but is not named. |
| Insufficient cash | `INSUFFICIENT_FUNDS` (alias `INSUFFICIENT_CASH`) | none | `borrow_operating_line` or more cash; not named. |
| Duplicate purchase | `PRECONDITION_FAILED` with `reason: 'ALREADY_INSTALLED'` and `enablingTool: 'get_automation_status'` | none | Read status, service/sell the existing asset. |
| Unbound / advisory rule | Night reason `no_execution_seam`; notice `AUTOMATION_RULE_ADVISORY`; `applied: false` | no farm variable (notice appended) | Message names `set_automation` and `buy_automation`; the advisory notice carries no structured enabling tool. |
| No power | Night reason `power_unavailable`; notice `POWER_UNAVAILABLE` (maps to `get_power_status`) | no farm variable (notice appended) | `refuel_generator`, `buy_automation`, or restore grid. |
| Worn-out condition | Asset no longer binds; `AUTOMATION_ASSET_WORN_OUT` alert with `enablingTool: service_automation` | none | `service_automation` (code map still says `buy_automation`, F-VC-12). |
| Failed Night execution | No throwing path in the ventilation branch; an effect that changes nothing records `applied: false` | none | Read `lastAutomationNight`/status. |

## Trace

| Link | Exact source |
|---|---|
| Purchase gates | `automation-assets.ts#buyAutomationAsset` (duplicate 162-169, scale 170-172, cap 173-175, funds 176-178) |
| Tool mapping | `operations.ts#operationsToolEntries (buy_automation)` (ALREADY_INSTALLED -> PRECONDITION_FAILED + enabling tool, lines 741-762) |
| Rule advisory | `automation.ts#runNightAutomations` (lines 749-767) |
| Power refusal | `automation.ts` rule branch 768-783; asset loop 820-835 |
| Wear stop | `automation-assets.ts#useAutomationAsset` (247-270), `#assetsForRuleKind` (330-339) |
| Worn alert | `automation-assets.ts#automationAssetConditionAlerts` (766-793) |
| Result-code registration | `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` contains `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `ALREADY_INSTALLED`, `UNKNOWN_ID`, `UNKNOWN_PRODUCT`; `PRECONDITION_FAILED` is canonical; `INSUFFICIENT_FUNDS` aliases to `INSUFFICIENT_CASH` |
| Evidence class | source-verified |

## Entity-specific checks

- **No failed automation mints inventory or cash.** Purchase refusals return before `postLedgerEntry`; the Night effect only reads/mutates herd health and asset condition; no automation failure path creates inventory or posts cash. The only automation cash postings are the successful purchase, service, maintenance, labour upkeep, and generator fuel.
- **Duplicate purchase is idempotent.** The engine refuses before any posting, so calling it twice cannot double-charge.
- **Retry.** All refusals return the original state reference, so the next call starts clean; the Night advisory repeats each Night while the condition persists.
- **Silent no-op.** A frost Night whose targeted herd set is empty (all range, or a linked herd that is range) returns unchanged with no note; the execution row is `applied: false` with reason `asset_executed:ventilation_controller:...`. This is the weakest recovery signal in the pack (F-VC-11).

## Findings

- F-VC-11 (Low): silent no-op when no eligible herd.
- F-VC-12 (Low): worn-out code map points at `buy_automation`.

Back to the [pack index](README.md).
