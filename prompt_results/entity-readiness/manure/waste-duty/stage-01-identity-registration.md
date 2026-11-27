# Stage 01 — Identity and registration — waste duty

Gate classification: **Exposed Pass; Reachable Partial; Effective Partial (F-14)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 11 duty kinds and `WASTE_DUTY_REGULATIONS` | `engine/waste-system.ts#WasteDutyKind:47-58`, `#WASTE_DUTY_KINDS:61-73`, `#WASTE_DUTY_REGULATIONS:439-491` |
| source-verified: 500¢ base spill penalty | `waste-system.ts#WASTE_SPILL_BASE_PENALTY_CENTS:23` |
| source-verified: `MAX_MANURE_FACILITIES = 12` belongs to storage, not waste | `manure-storage.ts:53` |
| source-verified: waste seam is optional | `state/types.ts#ExtendedSystemsState.waste:228` |
| source-verified/absent: no `waste duty` in storage/profile tables | `manure-storage.ts:40-44`, `manure-application.ts:37-66` |
| source-verified: duty costs priced but uncalled | `waste-system.ts#DUTY_COST_CENTS:79-91`, `#wasteDutyCostCents:126-132` (only public re-exports) |
| committed-artifact: waste handling documented | `lat.md/environmental-systems.md#Waste handling:19-23` |

## Full implementation trace

Public tool/action: `get_waste_status`, `collect_waste`, `record_spill`, `contain_spill`, `get_spill_status` (`tools/registry/operations.ts:49-178`); `perform_animal_care action:dispose` for dead stock.

Schema/registration: one entry each; `collectionDay` required 1–365 for status; `collected:true` required for collection.

Availability: operations domain, M/A/E for mutations; no certification gate.

Handler → engine mutation: `collect_waste` writes `lastCollectionDay`/`lastCollectionYearIndex`; `record_spill`/`contain_spill` mutate `waste.spills`; no duty-cost posting.

Scheduler/Night: `advanceWasteNightTick` (`finance/lending-night.ts:166`); `wasteInspectionOutcome` (`automation.ts:262` via `scheduler/index.ts:1847`).

Observation/alert: `get_waste_status` reports due, `lastCollectionDay`; `get_spill_status` lists spills.

Ledger/NAV/settlement: spill/inspection fines post; duty costs never post; no NAV bucket.

Invariants: `assertWasteState` (`state/invariants-waste.ts:7`) validates seam shape via `assertStateInvariants:141`.

Evidence class: source-verified; no runtime probe.

## Conclusion

The 11 duties and 500¢ base are real catalog-like constants and the seam is registered through tools, but the per-duty costs are never charged — the identity table is a regulation label set, not a priced facility registry.
