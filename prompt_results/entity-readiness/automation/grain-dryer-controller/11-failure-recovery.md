# Stage 11 — Failure modes and recovery

**Verdict: Partially functional (source-verified; one Low hint mismatch, one High
economic defect noted elsewhere).**

## Evidence matrix

| Failure | Layer / code | Non-destructive | Next path | Evidence |
|---|---|---|---|---|
| Scale below 60 acres | `automation-assets.ts#buyAutomationAsset` → `SCALE_NOT_MET` | yes (returns input state) | `currentScale`/`minScale` in data; tool reports `enablingTool: get_automation_status` (weak) | source-verified |
| Asset cap (20) | `buyAutomationAsset` → `RECORD_CAP_EXCEEDED` | yes | `enablingTool: sell_automation` | source-verified |
| Insufficient cash | `buyAutomationAsset` → `INSUFFICIENT_FUNDS` | yes | `enablingTool: borrow_operating_line` | source-verified |
| Duplicate purchase | `buyAutomationAsset` → `ALREADY_INSTALLED` (mapped `PRECONDITION_FAILED`) | yes | asset already exists; `reason: ALREADY_INSTALLED` | source-verified |
| Unknown asset kind | `buy_automation` → `UNKNOWN_PRODUCT` | yes | `allowed` via get status profiles | source-verified |
| Unbound/ambiguous rule | `automation.ts#runNightAutomations` → `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | yes | advisory names `set_automation` with `assetId`/distinct `ruleId`; worn-out names `service_automation`; none names `buy_automation` | source-verified |
| No power / load > backup | `automation.ts#runNightAutomations` → `power_unavailable` + `POWER_UNAVAILABLE` | yes | `refuel_generator` / `buy_automation`; `get_power_status` | source-verified |
| Worn-out (0 %) | `automation-assets.ts#assetsForRuleKind` excludes; advisory | yes | `service_automation` | source-verified |
| No persisted dryer | `automation-effects.ts#autoGrainDrying` → `AUTOMATION_NO_DRYER` | yes | `manage_storage` (`set_drying_temp` / `dry_batch`) | source-verified |
| Dryer out of service / condition 0 | `autoGrainDrying` → `AUTOMATION_DRYER_UNSERVICED` | yes | `manage_storage` (note), `service_automation` (stale map) | source-verified |
| Dryer tank short | `autoGrainDrying` → `AUTOMATION_NO_DRYER_FUEL` | yes | `manage_storage` (refuel_dryer) | source-verified |
| Drying cash short | `autoGrainDrying` → `AUTOMATION_NO_CASH` | yes | map says `pay_payroll` (wrong); message says metered fuel unaffordable | source-verified |
| Replay of same Night | `autoGrainDrying` once key → no second settle | yes | idempotent | source-verified |
| Second purchase of same kind | `ALREADY_INSTALLED` before ledger | yes | none needed | source-verified |

## Complete trace

- All purchase rejections return `{state, code}` with the original `state`; the
  tool returns `state` unchanged and a structured `data` block. No ledger entry,
  no asset mintage, no cash change.
- Night failures are logged as `executions` entries with `applied: false` and a
  specific `reason`; each also appends a notice with `enablingTool` (where
  built). No inventory, cash or condition change occurs on a failed effect
  (`executeAutomationAsset` only wears when `didWork`).
- **GDC-F2 (Low):** scale refusal's `enablingTool: get_automation_status` is
  read-only; the true remedy is `create_lease` or `buy_land`. The data still
  discloses `minScale`, `scaleBasis`, `currentScale`, so the agent can discover
  the gap, but the next tool is not named.
- **GDC-F3 (Low):** `AUTOMATION_NO_CASH` maps to `pay_payroll` (a payroll
  settlement tool) in `NOTICE_TOOL_BY_CODE`; the correct recovery is
  `borrow_operating_line` (or selling grain). The note carries no
  `enablingTool`, so the bad map entry is the visible hint.
- **GDC-F5 (Low):** `AUTOMATION_DRYER_UNSERVICED` map entry points at
  `service_automation` and `AUTOMATION_NO_DRYER_FUEL` at the yard `refuel` tool;
  the notice bodies say `manage_storage` and the notes supply `enablingTool:
  manage_storage`. Map entries should be corrected to `manage_storage`.
- No failed automation path mints inventory or cash: all effects either return
  the same state object (no-op) or return a freshly-built state whose only money
  movement is the metered fuel ledger entry (which is only posted on the
  success pass).
- One economic failure path remains: the overflow-batch fuel under-billing
  (`GDC-F1`, stage 05) means a "successful" Night can bill less fuel than the
  manual authority — an economic exploit, not a crash.
