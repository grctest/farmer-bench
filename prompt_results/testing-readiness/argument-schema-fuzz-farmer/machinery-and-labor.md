# Machinery and labor tool arguments

Domain coverage: `machinery` (25), `labor` (32), `operations` (42), `delegation`
(1) — **100 provider-visible entries**.

Evidence: `source-verified` against `src/farmbench/tools/registry/machinery.ts`,
`.../machinery-repair.ts`, `.../machinery-auction.ts`, `.../labor.ts`,
`.../labor-payroll.ts`, `.../labor-training.ts`, `.../labor-performance.ts`,
`.../operations.ts`, `.../delegation.ts`; `runtime-probed` with seed `1`, no
provider.

Relevant docs: `lat.md/tool-catalog.md#Machinery and labor`,
`lat.md/tool-domains.md#Dry run`,
`lat.md/runner-internals.md#Guards, limits, and validation`.

## Accepted and rejected inputs

| Call (seed 1 session) | Envelope code | Status | Assessment |
|---|---|---|---|
| `hire_contractor {}` | `VALIDATION_ERROR` | `rejected` | Required `service`/`operation` and field alternatives |
| `repair_machine {}` | `VALIDATION_ERROR` | `rejected` | Required `machineId` |
| `repair_machine {machineId: "M1", madeUpKey: "x"}` | boundary `ok` | — | Open hand-written schema silently accepted unknown key (F-04) |
| `activate_work_order {attachment_id: "x"}` | `VALIDATION_ERROR` | `rejected` | Provider advertises `attachmentId`; snake alternate rejected (F-03) |
| `start_work_order {donorId: "x"}` | `VALIDATION_ERROR` | `rejected` | Provider advertises `donor_id`; camel alternate rejected (F-03) |
| `recalibrate_sensor {madeUpKey: "x"}` | `NOT_FOUND` | `rejected` | Unknown key reached handler instead of validation error (F-04) |

## Schema notes

- `repair_machine` and `recalibrate_sensor` are hand-written TypeBox
  `Type.Object` schemas without `additionalProperties: false`; unknown keys pass
  `validateToolArgs`. `repair_machine` accepts `{machineId, madeUpKey}` with
  `ok: true`.
- `activate_work_order` advertises `attachmentId`, `boomHeight`,
  `cylinderConcave` and other camel keys; their snake aliases are rejected with
  `must NOT have additional properties`. `start_work_order` has the same issue in
  the opposite direction (`donor_id` advertised, `donorId` rejected).
- `hire_contractor` required alternatives work at the boundary; `fieldId` and
  `field_id` are both present in the generated validation table.
- `rest_until_fit` is referenced in `lat.md/tool-domains.md` and
  `lat.md/tool-catalog.md` but is not a registered or provider-visible tool
  (`findTool("rest_until_fit") === undefined`). Documentation drift (F-09).

## References

- `lat.md/tool-catalog.md#Machinery and labor`
- `lat.md/tool-domains.md#Dry run`
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
- `src/farmbench/tools/registry/machinery-repair.ts#repair_machine`
- `src/farmbench/tools/registry/machinery-repair.ts#recalibrate_sensor`
- `src/farmbench/tools/registry/labor.ts#laborToolEntries`
- `src/farmbench/tools/registry/operations.ts#operationsToolEntries`
- `src/farmbench/tools/registry/delegation.ts#delegationToolEntries`
- `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS`