# Stage 7 - Repair and parts

Verdict: **Fully functional** (source-verified). Finding GH-05 (Low, prompt drift).

## Claim under test

Repair must restore condition and clear the grounded/out-of-service state for a real price and delay, be reachable when the header is broken, be observable, and refuse a second claim in the same tick. The prompt names `repairStructureToolEntries` as the header repair path; the real path must be identified.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Repair tool | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` includes `repair_machine` (order 46), which looks up any `state.machinery.machines` record - headers included | source-verified |
| Downtime | `src/farmbench/engine/machinery.ts#repairDowntimeDays` (1047+) from condition gain, express, parts stock, peak season, vendor; consumed by `repairMachine` (1203) | source-verified |
| Price | `#machineRepairQuote` (`repairQuoteCents` parts + labour); posted once to `repairs`/`cash` through the ledger | source-verified |
| Availability when grounded | Grounding threshold is condition < 40; `repair_machine` has no "must be running" precondition and accepts a header at low condition | source-verified |
| Double claim | `REPAIR_ALREADY_PENDING` when `outOfService && readyTick > clock.ticks` (machinery-repair.ts 155-170) | source-verified |
| Observability | `get_machinery_status` publishes condition, `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds` (machinery.ts 718-755) | source-verified |

## GH-05 (Low): `repairStructureToolEntries` is structure-only

`machinery-repair.ts` 646-657 filters `repairToolEntries` to exactly `repair_structure`. It has no implement-repair role and no fleet-header caller. The prompt's instruction to verify it "exposes a repair path for this combine-mounted header" describes a symbol that does not do that. The capability exists under `repair_machine`, not this helper.

Fix (documentation, not code): correct the prompt/tool map to name `repairToolEntries`/`repair_machine` for header repair and keep `repairStructureToolEntries` described as structure-only. Positive regression: `repairStructureToolEntries` contains one entry named `repair_structure`. Negative: it contains no `repair_machine`.

## Notes

- Yard repair requires a stocked spare part and an available skilled hand; dealer repair requires cash and a longer queue. Both are live for a header.
- Repair resumes paused operator-held orders from the persisted `repairResumeWorkOrderIds` list (B489).
