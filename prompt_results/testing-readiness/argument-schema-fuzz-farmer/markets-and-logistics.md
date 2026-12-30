# Markets and logistics tool arguments

Domain coverage: `markets` (60), `logistics` (6), `storage` (6), `negotiation` (6),
`community` (11) — **89 provider-visible entries**.

Evidence: `source-verified` against `src/farmbench/tools/registry/markets.ts`,
`.../markets-specialty.ts`, `.../market-channels.ts`,
`.../logistics.ts`, `.../storage.ts`, `.../community.ts`; `runtime-probed` with
seed `1`, no provider.

Relevant docs: `lat.md/tool-catalog.md#Markets and logistics`,
`lat.md/tool-domains.md#Dry run`,
`lat.md/runner-internals.md#Guards, limits, and validation`.

## Accepted and rejected inputs

| Call (seed 1 session) | Envelope code | Status | Assessment |
|---|---|---|---|
| `sell_spot {}` | `PHASE_NOT_ALLOWED` | `rejected` | `sell_spot` is phase `E`; morning call fails phase gate before validation |
| `settle_elevator {}` | `PREVIEW_ONLY` | `rejected` | Handler-level preview result; no validation error |
| `get_elevator_matrix {quantity: 10}` | `VALIDATION_ERROR` | `rejected` | Provider advertises `quantity`; injected `quantityKg` is rejected (F-02) |
| `haul_load {scheduledDay: "x"}` | `VALIDATION_ERROR` | `rejected` | Provider advertises `scheduledDay`; dispatch omits it (F-01) |
| `get_inventory {lot_id: "L-NOPE"}` | `VALIDATION_ERROR` | `rejected` | Cross-domain `lot_id`/`inventoryLotId` alias defect |
| `sell_spot {__fuzz: true}` | validation ok (when phase allows) | — | Closed read/mutation surfaces differ; see F-01 |

## Schema notes

- `sell_spot` is declared phase `E`; attempts from morning receive
  `PHASE_NOT_ALLOWED` rather than a schema error. This is consistent with phase
  gating.
- `settle_elevator` and `haul_load` advertise prices the engine ignores (echoed in
  `ignoredArgs`); the probe did not observe caller price enforcement.
- `get_elevator_matrix` and `haul_load` carry provider keys that dispatch refuses
  (finding F-01): `scheduledDay`, `windowDays`, `event`, `sourceLotId`, and
  `quantity` are exposed in provider schemas but missing from the generated
  dispatch table or rejected after alias injection.
- `get_elevator_matrix {quantity: 10}` is the canonical reproduction of the
  `quantity` → `quantityKg` injection bug.
- `settle_elevator {}` returned `PREVIEW_ONLY` from the handler with no schema
  issue; this is an opaque outcome that agents must inspect, but it is not a
  session crash or silent mutation.

## References

- `lat.md/tool-catalog.md#Markets and logistics`
- `lat.md/tool-catalog.md#Competitors and the shared market`
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`
- `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`
- `src/farmbench/tools/registry/storage.ts#storageToolEntries`
- `src/farmbench/tools/registry/community.ts#communityToolEntries`
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
- `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`