# Stage 11 - Failure modes and recovery

**Verdict: Partially functional.**

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening, 365-day horizon. No runtime probe: each rejection is traced statically and is *not re-probed*.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | `buy_automation`, `set_automation`, `service_automation`, `sell_automation`, `report_grid_outage`, `refuel_generator`, `get_power_status`/`get_automation_status`. | `src/farmbench/tools/registry/operations.ts`; `src/farmbench/tools/registry/infrastructure.ts` | source-verified |
| Registration/availability predicate | Every refusal below happens inside an admitted tool (no placeholder/shadow entry); the dispatcher's phase/prerequisite gates add none for these tools. | `registry.ts#isAgentAdmitted` (962-964), `#availableToolsForState` (1054-1088) | source-verified |
| Handler | Tool-level rejections and their data are listed below. | `operations.ts`; `infrastructure.ts` | source-verified |
| Engine mutation | Every rejection returns the original state; no failed path mints cash, inventory or NAV. | `buyAutomationAsset` returns before line 192; `serviceAutomationAsset` returns before 515; `sellAutomationAsset` returns before 565; `reportGridOutage` returns before 306. | source-verified |
| Scheduler/Night caller | Night failures are recorded in executions/notices, never thrown for this entity. | `automation.ts` 749-783, 820-835 | source-verified |
| Persisted state/invariants | Failed calls leave state unchanged; the dispatcher envelope carries `stateHashBefore` when unchanged. | `runner/dispatcher.ts#invokeToolInternal` (973-994) | source-verified |
| Observation | `get_power_status` reports availability, switch condition, reserve alert, last executions; condition alerts name `service_automation`. | `operations.ts` 1000-1041; `automation-assets.ts` 766-793 | source-verified |
| Ledger/NAV settlement | No posting on any refusal. | As above. | source-verified |

## Failure-mode matrix

| Failure | Exact code and data | Recovery path | Non-destructive |
|---|---|---|---|
| Scale not met | `SCALE_NOT_MET` with `minScale`/`scaleBasis`/`currentScale` | Not reachable for this asset (`minScale: 0`) | yes |
| Cap exceeded | `RECORD_CAP_EXCEEDED` with `kind`, `capitalCents`, … but no `enablingTool` | `sell_automation` frees a slot, but the tool does not name it | yes |
| Insufficient cash | `INSUFFICIENT_FUNDS` with capital but no `enablingTool` | `borrow_operating_line`, not named here | yes |
| Duplicate purchase | `PRECONDITION_FAILED`, `reason: ALREADY_INSTALLED`, `enablingTool: get_automation_status` | read the installed asset | yes |
| Unbound/advisory rule | Night `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | message names `set_automation`/`buy_automation` (GAT-08) | yes (notice only) |
| No power | Night `power_unavailable` + `POWER_UNAVAILABLE` (twice, GAT-12) | message names refuel/buy; no `enablingTool` field | yes |
| Worn-out switch | Night advisory (GAT-08) + condition alert `service_automation` | `service_automation` | yes |
| Failed Night execution | Dispatcher classifies a thrown handler error; no throwing path exists for the switch effect. | retry / status | n/a |
| Outage already reported | `PRECONDITION_FAILED`, `reason: ALREADY_OUT`, prior cause/remaining | wait, or `extend` - which the schema cannot express (GAT-02) | yes |
| Refuel with no generator | `UNKNOWN_ID`, reason `no installed automatic-transfer generator` | buy/register a generator | yes |
| Refuel with no cash | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` | borrow | yes |
| Service at full condition | `PRECONDITION_FAILED`, `reason: NO_REPAIR_NEEDED`, condition/fee | nothing needed | yes |
| Sell at 0% condition | `PRECONDITION_FAILED` (proceeds 0) | `service_automation` first | yes |

## Findings

### GAT-17 - Purchase refusals omit the recovery tool (Low)

`buy_automation` publishes `minScale`, `currentScale` and `capitalCents`, but for `INSUFFICIENT_FUNDS` and `RECORD_CAP_EXCEEDED` it does not name an enabling tool (compare `refuel_generator`, which returns `enablingTool: borrow_operating_line` for insufficient cash). The duplicate refusal does name `get_automation_status`.

- **Fix:** in `operations.ts` 741-762 add `enablingTool: 'borrow_operating_line'` for `INSUFFICIENT_FUNDS` and `enablingTool: 'sell_automation'` (or `get_automation_status`) for `RECORD_CAP_EXCEEDED`.
- **Positive regression:** a 1,000,000¢-cash purchase refusal carries `enablingTool: borrow_operating_line`; a full inventory carries `sell_automation`.
- **Negative regression:** the duplicate refusal still carries `get_automation_status`, and every refusal leaves `stateHashBefore === stateHash`.

See also GAT-02 (outage schema), GAT-08 (worn-out guidance) and GAT-12 (power notices) for the recovery defects of this stage.
