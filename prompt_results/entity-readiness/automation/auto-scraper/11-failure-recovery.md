# Stage 11: Failure modes and recovery

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Every failure is returned through a registered tool code (or a registered alias). |
| Reachable | PASS | All failure paths are handler branches with explicit preconditions. |
| Executed | PASS | Each refusal returns the input state reference; none posts or mints. |
| Effective | PARTIAL | Codes are specific, but some refusals omit the next enabling tool (AS-F15) and the rule cap is not guarded (AS-F09). |
| Observable and recoverable | PARTIAL | Most paths name a tool; the worn-out Night advisory names the wrong one (AS-F04). |
| Settled and durable | PASS | No failed automation mints cash, inventory or an asset. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed. |

## Failure enumeration

| Failure | Behaviour | Non-destructive? | Actionable path |
|---|---|---|---|
| Scale not met | `SCALE_NOT_MET`; data carries `minScale`, `scaleBasis`, `currentScale`, capital and maintenance (`operations.ts` 741-761). | Yes, no posting. | Grow the qualifying enterprise. |
| Record cap | `RECORD_CAP_EXCEEDED` from `buyAutomationAsset` (173-175); invariant also enforces 20. | Yes. | Sell an asset (`sell_automation`). |
| Insufficient cash (buy) | `INSUFFICIENT_FUNDS` (legacy alias of `INSUFFICIENT_CASH`); no enabling tool in data. | Yes. | Borrow/sell (not named - AS-F15). |
| Duplicate purchase | Engine `ALREADY_INSTALLED` -> tool `PRECONDITION_FAILED` with `enablingTool: get_automation_status`. | Yes. | Read status; service or sell. |
| Unbound rule | `no_execution_seam` + `AUTOMATION_RULE_ADVISORY`; farm effect unchanged. | Yes (notice only). | `set_automation` (assetId path not exported - AS-F01). |
| Worn-out asset | Advisory names `buy_automation`, which refuses as already installed. | Yes. | Actually `service_automation` (AS-F04). |
| No power | `power_unavailable` execution + `POWER_UNAVAILABLE` notice; no wear. | Yes. | `refuel_generator`, `buy_automation`, `get_power_status`. |
| No storage / no headroom | `AUTOMATION_NO_MANURE_STORAGE`; pool untouched; no wear. | Yes. | `manage_manure`. |
| Failed Night effect | Effect functions return the input state on a no-op; no partial ledger write. | Yes. | Note code. |
| Service with no need | Tool maps `NO_REPAIR_NEEDED` to `PRECONDITION_FAILED` with condition and annual fee. | Yes. | None needed. |
| Service with no cash | `INSUFFICIENT_FUNDS`; data only `assetId`. | Yes. | Borrow (not named - AS-F15). |
| Sale at zero condition | `PRECONDITION_FAILED`; proceeds <= 0. | Yes. | `service_automation` (not named - AS-F15). |
| Rule cap | 401st distinct rule is accepted, then the next invariant sweep throws (AS-F09). | **No** - can end the attempt as a harness error. | Needs a handler cap. |

## Details

- Result codes emitted here are registered or aliased: `SCALE_NOT_MET` (`tool-codes.ts` 389), `RECORD_CAP_EXCEEDED` (530), `ALREADY_INSTALLED` (577), `INSUFFICIENT_FUNDS` as a legacy alias of `INSUFFICIENT_CASH` (67). `NO_REPAIR_NEEDED` never reaches the wire because the handler maps it to `PRECONDITION_FAILED`.
- Every refusal branch in the three handlers returns the original `state`; none constructs a partial asset or posts a ledger entry before a gate.
- `set_automation` validates unknown kind/field/herd/asset and conflicting asset bindings before writing, so a rejected rule does not replace an existing one (it returns before `rules[existing] = rule`).
- The one guard-path failure is the rule-count cap: `assertAutomation` bounds the array at 400 (`invariants-advanced-systems.ts` 36, 166-169) but `set_automation` never checks the count.

## Findings

- [AS-F04](findings-and-fixes.md#as-f04-medium-worn-out-advisory-names-buy_automation)
- [AS-F09](findings-and-fixes.md#as-f09-medium-set_automation-has-no-rule-count-guard)
- [AS-F15](findings-and-fixes.md#as-f15-low-refusals-omit-actionable-enabling-tools)

Back to the [pack index](README.md).
