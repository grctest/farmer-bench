# Stage 1 - Identity and registration

The waste duty must load as a named, priced duty set with its published constants, bounded records and state-backed exposure.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Base spill penalty 500c | Pass | source-verified | `src/farmbench/engine/waste-system.ts#WASTE_SPILL_BASE_PENALTY_CENTS = 500` (`:44`) |
| Eleven duty kinds | Pass | source-verified | `#WASTE_DUTY_KINDS:91-103` (container_return, chemical_disposal, spill_cleanup, used_oil, tyres_batteries, plastic_twine, dead_stock, manure_storage, dust_control, well_decommission, noxious_weeds) |
| Priced per duty | Pass | source-verified | `DUTY_COST_CENTS:109-121`; `#wasteDutyCostCents:156-162`; `#chargeWasteDuty:172-197` posts cash |
| Regulation linkage | Partial | source-verified | `#WASTE_DUTY_REGULATIONS:787-839` maps each duty to a regulation *domain string* (`label_law`, `spill_reporting`, ...); the comment at `:780-786` says the realism/regulations catalog is a stub so these are not catalog ids |
| Facility cap | Pass | source-verified | `src/farmbench/engine/manure-storage.ts#MAX_MANURE_FACILITIES = 12` (`:110`), enforced at `:363` and by `src/farmbench/engine/state/manure-invariants.ts:344` |
| State-backed exposure | Pass | source-verified | `get_waste_status` (`src/farmbench/tools/registry/operations.ts:68-162`), `get_spill_status` (`:163-189`), `collect_waste` (`:190-243`), `record_spill` (`:244-319`), `contain_spill` (`:320-383`), scouting through `manureAlerts` |
| Records bounded | Pass | source-verified | Spill records and stamps are bounded arrays validated by `src/farmbench/engine/state/invariants-waste.ts` |

## Full trace

- **Public tool/action:** `get_waste_status`, `collect_waste`, `record_spill`, `contain_spill`, `get_spill_status`, `activate_pollution_rider`.
- **Handler:** `src/farmbench/tools/registry/operations.ts:68-383` and the rider entry at `:857+`.
- **Mutation:** `extendedSystems.waste` (`operations.ts:218-223`, `307-313`, `366-375`); `pollutionRider` (`waste-system.ts:919-933`).
- **Night caller:** `advanceWasteNightTick` from `src/farmbench/engine/finance/lending-night.ts:171`.
- **Observation:** `get_waste_status` night-sweep block (`operations.ts:145-157`).
- **Ledger effect:** `utilities`/`cash` for duties (`waste-system.ts:172-197`); `fines`/`cash` for penalties.
- **Source symbols:** `WASTE_DUTY_KINDS`, `WASTE_DUTY_REGULATIONS`, `WASTE_SPILL_BASE_PENALTY_CENTS`, `MAX_MANURE_FACILITIES`.
- **Evidence class:** source-verified.

## Analysis

The duty identity is real and complete at eleven kinds with a published cost table that is actually charged. The regulation linkage is the weak part: it is a provisional domain label, not a catalog id, so an agent cannot trace a duty to a shipped regulation record.

## Stage findings

- **WD-06 (Low):** regulation references are provisional strings, not catalog ids.
