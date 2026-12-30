# Information, compliance, and systems tool arguments

Domain coverage: `documents` (4), `compliance` (10), `certification` (3),
`events` (5) — **22 provider-visible entries**.

Evidence: `source-verified` against `src/farmbench/tools/registry/documents.ts`,
`.../compliance.ts`, `.../certification.ts`, `.../events.ts`,
`.../info-events.ts`, `.../info-economy.ts`, `.../info-records.ts`;
`runtime-probed` with seed `1`, no provider.

Relevant docs: `lat.md/tool-catalog.md#Info, compliance, and systems`,
`lat.md/tool-domains.md#Result codes`,
`lat.md/error-model.md#Validation boundaries`.

## Accepted and rejected inputs

| Call (seed 1 session) | Envelope code | Status | Assessment |
|---|---|---|---|
| `get_programs {}` | `OK` | `ok` | Read-only status accepted |
| `get_insurance_status {}` | `OK` | `ok` | Read-only status accepted |
| `get_safety_status {}` | `OK` | `ok` | Read-only status accepted; includes `enablingTool: "buy_ppe"` |
| `get_validity_status {}` | `OK` | `ok` | Read-only read accepted |
| `attend_event {event_id: "nope"}` | `NOT_FOUND` (`rawCode: UNKNOWN_ID`) | `rejected` | Includes `available` list; discoverable |
| `file_report {}` | `VALIDATION_ERROR` | `rejected` | Includes `knownReportTypes` in data |
| `file_report {__fuzz: true}` | `VALIDATION_ERROR` | `rejected` | Closed schema |
| `manage_consultation {action: "request"}` | `VALIDATION_ERROR` | `rejected` | Conditional required groups (`specialistId`, `topic`, `brief`) |
| `manage_livestock` is in the field/livestock report | — | — | Its unknown action returns `NOT_FOUND` (F-06) |

## Schema notes

- `attend_event` accepts `eventId`, `event` and `event_id` and returns the
  published list when unknown; this is a positive discoverability example.
- `file_report` returns a domain rejection containing `knownReportTypes`; the
  boundary accepts an empty call and the handler supplies the discovery list.
- `manage_consultation` correctly enforces the action-scoped required groups
  (`specialistId`, `topic`/`subject`, `brief`/`question`) through
  `CONDITIONAL_REQUIRED_TOOL_ARGS`.
- `get_safety_status` exposes `enablingTool: "buy_ppe"` in the accepted payload;
  rejected calls in this group still often omit `enablingTool`.
- `_event`/`scheduledDay` generated-schema omissions (F-01) also affect event
  booking tools in this group where they use the generic fallback table.

## References

- `lat.md/tool-catalog.md#Info, compliance, and systems`
- `lat.md/tool-catalog.md#Information economy`
- `lat.md/tool-catalog.md#Land and manure`
- `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries`
- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`
- `src/farmbench/tools/registry/info-records.ts`
- `src/farmbench/tools/registry/documents.ts#documentsToolEntries`
- `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`
- `src/farmbench/tools/registry/certification.ts#certificationToolEntries`
- `src/farmbench/tools/registry.ts#CONDITIONAL_REQUIRED_TOOL_ARGS`