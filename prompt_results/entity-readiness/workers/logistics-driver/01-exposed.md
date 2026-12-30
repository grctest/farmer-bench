# 01 — Exposed

Gate: exactly one registry entry, correct phase/domain, provider-visible,
exported schema admits every handler action/argument/alias/alternative, no
placeholder or shadow registration.

## Trace

- Registry: `src/farmbench/tools/registry.ts` spreads `laborToolEntries`
  (`registry/labor.ts`), `laborPayrollToolEntries`
  (`registry/labor-payroll.ts`), `laborPerformanceToolEntries`
  (`registry/labor-performance.ts`), `workforceToolEntries` (`registry/workforce.ts`)
  and `logisticsToolEntries` (`registry/logistics.ts`).
- Admission: `providerVisibleTools()` filters on `isAgentAdmitted`
  (`placeholder !== true && agentSafe !== false`). None of the driver tools sets
  `placeholder`.
- Phase/domain: `hire_worker` (`labor`, `M/A/E`), `pay_payroll` (`labor`,
  `M/A/E`), `manage_workforce` (`labor`, `M/A/E`), `haul_load` (`logistics`,
  `M/A/E`), `settle_elevator` (`logistics`, `M/A/E`), `delegate_work_order`
  (`labor`, `M/A/E`), `verify_task` (`labor`, `M/A/E`).
- Schemas: `exportToolSchemas()` emits each provider-visible tool's
  `inputSchema`; the fallback vocabulary
  (`src/farmbench/tools/input-schema-fallbacks.json`) contains the driver keys
  (`role`, `skill`, `hourlyWageCents`, `shiftHours`, `lotId`/`lot_id`,
  `bushels`, `dest`, `fieldId`, `machine_id`, `operator_id`, `specialty`,
  `certification`, `workOrderId`, `workerId`).

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Single registration per tool name | `tools/registry/*.ts` (`rg` for `name: '...'`) | source-verified | Pass — one hit each |
| Provider-visible | `tools/registry.ts#providerVisibleTools` | source-verified | Pass |
| Correct phase/domain | tool entries | source-verified | Pass |
| Schema admits handler keys | fallback vocabulary + `exportToolSchemas` | source-verified | Pass (except aliases, LOG-10) |
| No placeholder/shadow | `isAgentAdmitted` | source-verified | Pass |
| `toolAcceptsDryRun` for haul_load | `tests/unit/entity-readiness/workers-logistics-driver.test.ts` LOG-011 | committed-artifact | Per test: logistics tools refuse `dry_run` |

## Notes

- Handler reads `dest`/`destination` and `operatorId`/`operator`/`operator_id`;
  the exported vocabulary lacks `destination` and `operator` (LOG-10, Low).
- `haul_load` is dispatch-gated by the arena; at the schema level the union
  vocabulary admits every canonical key.

**Gate result: Exposed (with one Low schema-alias drift, LOG-10).**
