# 11. Failure modes and recovery

## Scope

Enumerate scale-not-met, cap-exceeded, insufficient cash, unbound/advisory rule,
no power, worn-out condition, a failed Night execution and duplicate purchase;
each must be specific, non-destructive and actionable, and no failed automation
may mint inventory or cash.

## Stage verdict

**Pass with Low actionability gaps (source-verified).** Every failure path is
specific and non-destructive; two refusal payloads do not name the best next
tool (F-04, F-05).

## Failure matrix

| Failure | Code / reason | State effect | Next path | Evidence |
|---|---|---|---|---|
| Scale < 40 dairy head | `SCALE_NOT_MET` | none; reports `currentScale`, `minScale`, `scaleBasis` | `enablingTool: get_automation_status` (weak, F-04) | source-verified |
| 20-asset cap | `RECORD_CAP_EXCEEDED` | none | `enablingTool: sell_automation` | source-verified |
| Cash < 18,000,000¢ | `INSUFFICIENT_FUNDS` | none | `enablingTool: borrow_operating_line` | source-verified |
| Duplicate asset | `PRECONDITION_FAILED` (`reason: ALREADY_INSTALLED`) | none | `enablingTool: get_automation_status` | source-verified |
| Unknown linked id | `UNKNOWN_ID` | none | reports `kind`/`capitalCents` | source-verified |
| Unbound rule (no asset) | `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | notice only | message names `buy_automation` | source-verified |
| Unbound installed asset | `no_enabled_rule` execution record | none | `set_automation` | source-verified |
| Worn-out asset | advisory names `service_automation` | none; asset remains at 0 | `service_automation` | source-verified |
| No power | `power_unavailable` + `POWER_UNAVAILABLE` | none; no wear | `refuel_generator` / `buy_automation` | source-verified |
| Failed Night execution | advisory / power refusal | no cash/inventory minted | per message | source-verified |
| Service already full | `PRECONDITION_FAILED` (`NO_REPAIR_NEEDED`) | none | — | source-verified |
| Unknown asset id | `UNKNOWN_ID` | none | — | source-verified |

## Full trace

- **Public tool/action**: `buy_automation`, `set_automation`,
  `service_automation`, `sell_automation`, `report_grid_outage`,
  `get_power_status`.
- **Exact schema**: as in stages 2, 3, 6, 10, 7.
- **Registration / availability predicate**: as above; no failure path is
  hidden behind a different phase.
- **Handler / engine**:
  - `buyAutomationAsset` checks in order: profile exists (`UNKNOWN_PRODUCT`),
    auto_feeder herd requirement (`VALIDATION_ERROR`), linked id exists
    (`UNKNOWN_ID`), duplicate (`ALREADY_INSTALLED`), scale (`SCALE_NOT_MET`),
    cap (`RECORD_CAP_EXCEEDED`), cash (`INSUFFICIENT_FUNDS`). Every failure
    returns `{ ok: false, code }` and the handler returns the **original** state.
  - `runNightAutomations` refuses unbound/worn/power without mutating herd or
    ledger; it only appends a bounded notice and an execution record.
  - `serviceAutomationAsset` refuses at 100 (`NO_REPAIR_NEEDED`) and on
    insufficient cash (`INSUFFICIENT_FUNDS`); `sellAutomationAsset` refuses
    unknown id and zero proceeds; both return the input state on refusal.
- **Scheduler / Night caller**: `runNightAutomations` is re-run per Night; a
  refusal closes the Night with no state change other than notices.
- **Persisted state / invariants**: the invariant hub still validates the state
  after every refusal; no partial ledger entry exists because posting happens
  after every gate.
- **Observation / alert**: each refusal carries a code, and most carry the
  profile figures; the observation alert ledger reports the reason and
  enabling tool.
- **Ledger / NAV settlement**: no posting on any refusal. No failed path mints
  inventory, milk lots, cash or NAV.
- **Exact source symbols**:
  `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`,
  `#serviceAutomationAsset`, `#sellAutomationAsset`,
  `src/farmbench/engine/automation.ts#runNightAutomations`,
  `src/farmbench/tools/registry/operations.ts#buy_automation`.
- **Evidence class**: `source-verified`.

## Findings

- **F-04 (Low)**: `SCALE_NOT_MET` and the duplicate refusal point at the
  read-only `get_automation_status` instead of a scale/install-enabling tool.
- **F-05 (Low)**: the status read for a failing power gate has no next-tool
  field; the next tool is only in the transient Night notice.

## Regression scenarios

- Positive: every refusal in the matrix returns the specific code with the
  original cash, ledger, inventory and herd state bit-identical.
- Negative: an unpowered, worn-out or unbound rule must not create a milk lot or
  change cash; a repeated `buy_automation` with the same kind/link must be
  refused without a second posting.
