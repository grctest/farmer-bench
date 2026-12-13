# Stage 7 - Repair and parts

Verdict: **Fully functional** (source-verified). Finding GH-05 (Low, prompt drift).

## Claim under test

Repair restores condition and clears grounding for a real price and delay, is reachable when the header is broken, is observable, and a second claim in the same tick fails safely. The prompt names `repairStructureToolEntries`; the real path must be established.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Repair tool | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` includes `repair_machine` (order 46), which looks up any fleet machine, headers included | source-verified |
| Downtime | `src/farmbench/engine/machinery.ts#repairDowntimeDays` 1047+ from condition gain, express, parts stock, peak season, vendor; consumed by `repairMachine` 1203 | source-verified |
| Price | `machineRepairQuote` (parts + labour), posted once `repairs`/`cash` | source-verified |
| Reachable when grounded | No running precondition; grounding is condition < 40 and the tool accepts a low-condition header | source-verified |
| Double claim | `REPAIR_ALREADY_PENDING` when `outOfService && readyTick > clock.ticks` (machinery-repair.ts 155-170) | source-verified |
| Observable | `get_machinery_status` publishes condition, `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds` (machinery.ts 718-755) | source-verified |

## GH-05 (Low): `repairStructureToolEntries` is structure-only

`machinery-repair.ts` 646-657 filters to exactly `repair_structure`; it has no implement-repair role or fleet-header caller. The header capability lives under `repair_machine` in `repairToolEntries`. Fix: documentation - correct the prompt/tool map. Positive regression: the filtered list has one `repair_structure`. Negative: it has no `repair_machine`.

## Notes

- Yard repair needs a stocked spare part and a skilled hand; dealer repair needs cash and a longer queue. Both apply to a header.
- Repair resumes paused operator-held orders from `repairResumeWorkOrderIds`.
