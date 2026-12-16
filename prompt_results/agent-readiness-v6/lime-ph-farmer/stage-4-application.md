# Stage 4 - Application (order lime, apply_lime, work order, staleness)

Verdict: **Partially functional** - stock is checked but not reserved. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `order_input`, `apply_lime` via `fieldWorkToolEntries`/`createLimeWorkOrder` registered once. |
| Reachable | pass | Requires delivered ton-priced lime inventory, a kitted spreader and a runnable machine/operator (or queue). |
| Executed | pass | `createLimeWorkOrder` validates rate (0,10], zone acres, inventory, spreader kit, pH ceiling; `maybeActivateCropWorkOrder` activates; `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` settles and `src/farmbench/engine/soil.ts#applyLime` changes pH.
| Effective | pass | Incorporation planned vs surface-only credit is disclosed; expected pH delta is shown before consumption.
| Observable / recoverable | pass | Refusals name the enabling tool (buy lime, configure machine, activate).
| Settled / durable | **partial** | The booking checks `availableTons` against current inventory but does not reserve it; two queued lime orders can each pass the check and later consume the same tons (F-LP-04).
| Repeatable / economical | pass | Multiple applications per season.

## Trace

- Tool: `apply_lime {field_id, tonsPerAcre, zoneId?/zones?, spreaderId?, machine/operator}`.
- Engine: `createLimeWorkOrder`, `applyLimeWorkOrder`, `applyLime`, `LIME_HOPPER_CAPACITY_KG`, `LIME_PH_CEILING`.
- Handler: `fieldWorkToolEntries` -> lime module.
- Night caller: scheduler completion.
- Persisted state: work order, field lime record.
- Observation/alert: order status and warnings.
- Ledger/NAV: lime inventory debit, spreader fuel/wear.
- Exact symbols as above.

## Notes

F-LP-04 in findings-and-fixes.md.
