# Stage 11: Failure modes and recovery

**Stage verdict: Partially functional** - evidence class **source-verified** unless a row says otherwise.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Every rejection below is on a registered tool. |
| Reachable | PASS | Each can be produced from ordinary state except the 401-rule crash, which needs repeated calls. |
| Executed | PARTIAL | Rejections return the original state; one input gap (rule cap) escapes to the tick. |
| Effective | PASS | No failed automation mints inventory or cash; the buy/sell/service paths return before posting. |
| Observable and recoverable | PARTIAL | Most refusals name the reason; several name no enabling tool. |
| Settled and durable | PASS | A refused call commits nothing. |
| Repeatable and economical | N/A | Stage 12. |

## Failure inventory

| Failure | Source behaviour | Specific / non-destructive / actionable |
|---|---|---|
| Scale not met | `buyAutomationAsset` -> `SCALE_NOT_MET`; tool data carries `minScale`, `scaleBasis`, `currentScale` | Specific and non-destructive; **no enabling tool** (IC-M3) |
| Record cap | `RECORD_CAP_EXCEEDED` at 20 assets | Specific; no enabling tool (`sell_automation` would free a slot) |
| Insufficient cash | `INSUFFICIENT_FUNDS` -> `INSUFFICIENT_CASH`; data carries capital and profile facts | Specific; no enabling tool (`borrow_operating_line` is the usual path) |
| Duplicate purchase | `ALREADY_INSTALLED` -> `PRECONDITION_FAILED` + `enablingTool: get_automation_status` | Yes |
| Unbound or advisory rule | Non-irrigation: `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` with the exact next step. Irrigation: no advisory, rule proposes an order (IC-L4) | Partial |
| No power | `power_unavailable`; `IRRIGATION_POWER_UNAVAILABLE` / `POWER_UNAVAILABLE` notices; `get_power_status` reserve alert -> `refuel_generator` | Yes |
| Worn-out condition | `assetForRule` excludes it; condition alert with `service_automation`; execution log says `no_enabled_rule` (IC-L1) | Mostly |
| Failed Night execution | Effect functions clamp/bound inputs; a thrown `TypeError` from the tick is classified `HARNESS_ERROR` by `classifyToolError` | Not agent-recoverable |
| Too many rules | `set_automation` has no cap; the 401st rule persists and the next validated Night close throws in `assertAdvancedSystemsState` (IC-M5) | No |

## Trace

- Buy refusals: `src/farmbench/tools/registry/operations.ts#buy_automation` maps only `ALREADY_INSTALLED`; other engine codes pass through with `reason` and profile facts.
- Service refusals: `service_automation` maps `NO_REPAIR_NEEDED` to `PRECONDITION_FAILED` with `reason`, `conditionPct` and `annualMaintenanceCents`; `UNKNOWN_ID` and `INSUFFICIENT_FUNDS` pass through.
- Sale refusals: `sell_automation` -> `UNKNOWN_ID` with `reason: 'UNKNOWN_ASSET'`, or `PRECONDITION_FAILED` at zero proceeds.
- Rule setup: `set_automation` returns `UNKNOWN_ID` for an unknown `assetId` or for cancelling a missing rule, and `VALIDATION_ERROR` for a kind mismatch or an asset already bound by another enabled rule.
- Worn-out / unpowered: Stage 6 and Stage 7.
- Rule cap: `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation` calls `boundedArray(automation.rules, ...)` with `MAX_ADVANCED_SYSTEM_ENTRIES = 400`; `set_automation` never checks the length.

## Entity-specific checks from the prompt

- Each rejection is specific, non-destructive and leaves an actionable path: mostly yes; exceptions are the missing enabling tools on scale/cap/cash and the rule-cap crash.
- No failed automation mints inventory or cash: yes.

## Findings

- **IC-M5** - `set_automation` accepts more than the 400-rule invariant cap, turning agent input into a `HARNESS_ERROR`.
- **IC-L4** - unbound `irrigation_timer` gets no asset advisory.
