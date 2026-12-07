# Stages 3–4: configuration/mount and construction work enabled

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 3 configuration | Stage 4 construction |
|---|---|---|
| Public tool/action | `configure_machine` (`machinery-configure.ts:37`) | `start_work_order` / `activate_work_order` |
| Registration & availability | machine delivered, attachment in fleet | construct order with loader |
| Handler | `checkMachineConfigure` (`machinery.ts:832`) | `machineCapabilityVerdict` (`machine-capability.ts:111`) |
| Engine mutation | stamps attachment, switch hours/km | `applyStructureConstruction` |
| Scheduler/Night | activation binds machine | `applyFieldOperationCompletion` (`crop-operations.ts:1533`) |
| Persisted state | `machine.configure` | `structure.lastConstructWorkOrderId` |
| Observation/alert | configure status | `STRUCTURE_CONSTRUCTED` notice |
| Ledger/NAV | switch cost/hours | resale uplift recomputed |
| Exact symbol | `ATTACH_SWITCH_HOURS` `machinery.ts:761`, `SWITCH_TRAVEL_KMH` `:766` | `CONSTRUCT_CONDITION_GAIN_PCT` `infrastructure-assets.ts:110` |
| Evidence class | source-verified | source-verified |

## Stage 3 — Configuration and mount

- `ATTACH_SWITCH_HOURS = 0.5` and `SWITCH_TRAVEL_KMH = 8`
  (`machinery.ts:761`, `:766`); `checkMachineConfigure` returns
  `switchHours`/`switchKm` from them (`:938-957`).
- The catalog row is `mount: self_propelled` with `required_power_hp: null`
  (`equipment.json:445-447`), so no separate power unit is required.
- `constructAttachmentGate` refuses a sub-task the attachment is not suitable
  for with `WRONG_ATTACHMENT` (`application-constraints.ts:2028-2036`). For the
  bucket the suitable set is `dig/lift/carry` (`:1996`), so a `grade` job is
  refused. The refusal names the suitable tasks (`:2034`) and
  `machineCapabilityVerdict` sets `enablingTool: configure_machine`
  (`machine-capability.ts:462`), which is actionable.

## Stage 4 — Construction work enabled

- `CONSTRUCT_CONDITION_GAIN_PCT = 10` (`infrastructure-assets.ts:110`).
- `applyStructureConstruction` restores condition, recomputes resale from the
  stable basis, and is idempotent on `lastConstructWorkOrderId`
  (`infrastructure-assets.ts:1466-1507`).
- It is called from the construct completion path
  (`crop-operations.ts:1542-1550`).
- The loader construct gate reads the attachment's suitability and rating from
  catalog state (`machine-capability.ts:428-475`), not a caller label.
- A non-construct job is not routed through this gate; `construct` is the only
  operation that reaches `applyStructureConstruction`.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 3 Configuration | Fully functional | 0.5 h / 8 kph switch, self-propelled, actionable refusal |
| 4 Construction | Fully functional | real condition gain, idempotent, catalog-driven gate |
