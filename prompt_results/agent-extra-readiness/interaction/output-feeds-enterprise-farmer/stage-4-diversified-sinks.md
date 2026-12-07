# Stage 4: Diversified sinks

Digestate and field-to-energy must consume real quantities and post their
effects once.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `apply_digestate`, `convert_field_to_energy` (tools/registry/diversification.ts:229-256, 391-419) |
| Reachable | Pass | Handler calls at same file:236 and 393 |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Digestate consumed at engine/diversified-enterprises.ts:1271-1275 |
| Observable | Pass | `get_enterprise_status` returns energy sites/digesters (tools/registry/diversification.ts:425-439) |
| Settled | Pass (source) | Ledger legs at engine/diversified-enterprises.ts:1276-1295, 619-644 |
| Repeatable | Pass | Once-per-field-per-day guard (1237-1251) |

## Trace

- Tool/schema: `apply_digestate` takes `fieldId`; `convert_field_to_energy`
  takes `technology`, `fieldId` and optional `acres`
  (tools/registry/diversification.ts:200-228).
- Registration/availability: entries order 135 and 132 (same file).
- Handler: `applyDigestate` (393) and `convertFieldToEnergy` (236).
- Engine mutation: digestate picks the first positive digestate lot
  (engine/diversified-enterprises.ts:1252-1255), applies kg bounded by lot and
  acres (1263-1266), consumes inventory (1271-1275), applies nitrogen/residue
  to soil (1296-1304) and stamps the field day (1302-1303). Field-to-energy sets
  `field.energyUse` (660-668) and appends a NAV structure (675-685).
- Scheduler/Night caller: `settleEnergyContracts` is a tool path; energy
  settlement marks `lastSettledYearIndex` (774-785, 879-899).
- Persisted state/invariants: diversified records bounded and validated by
  `assertDiversifiedState` (engine/state/invariants.ts:136).
- Observation/alert: `get_enterprise_status`; `byproductSaleGate` explains that
  digestate is applied, not sold (engine/diversified-enterprises.ts:304-327).
- Ledger/NAV: digestate application debit fertilizer / credit inventory
  (1276-1295); energy conversion posts capital and decommission liability
  (619-644).
- Source symbols: `applyDigestate`, `convertFieldToEnergy` in
  `src/farmbench/engine/diversified-enterprises.ts`.
- Evidence class: source-verified.

## Notes

Field-to-energy consumes a field's crop use (land), not harvested output; it
is a land sink, while digestate is the output-consuming sink. Both post once
per action.
