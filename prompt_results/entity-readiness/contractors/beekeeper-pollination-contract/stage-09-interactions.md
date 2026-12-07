# Stage 9 — Interaction with fields, herds, machines and staff

**Gate verdict: Fully functional** (source-verified).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Touches only apiary + field state | Pass | Accept mutates `apiaryContracts`, `apiarySeams`, `ledger`, `finance` (`registry-apiary-contracts.ts:510-527`). |
| Colonies move onto target field | Pass | Seam `fieldId` set at accept (`477-489`). |
| Pollination-sensitive yield responds | Pass | `pollinationFactor` in the agronomy tick (`agronomy.ts:1337-1356`). |
| No work order / machine / staff bound | Pass | No work-order or machinery mutation in the contract handler. |
| Bloom spray beside rented hives checked | Pass | Harvest bee hazard (`crop-completion-harvest.ts:1084-1099`); fallout (`bees.ts:1609-1626`). |
| Apiary quality gates do not conflict | Pass | Placement factor is an input to `effectiveHives`, not a separate accept gate. |
| Hidden state does not block accept | Pass (source) | Accept only needs offer, colonies, cash; all reported in rejections. |

## Trace

- **Tool / schema:** `accept_contract`.
- **Handler:** `manageApiaryContracts`.
- **Engine mutation:** seams + contract.
- **Scheduler / Night:** apiary system (`bees.ts:970-1874`).
- **Persisted state / invariants:** apiary seams validated
  (`invariants-foundation.ts:46,552`).
- **Observation / alert:** apiary observation projection reads seams
  (`apiary-quality.ts:1148-1166`).
- **Ledger / NAV:** deposit (stage 10).
- **Source symbols:** `manageApiaryContracts`, `apiaryObservationProjection`,
  `beeHazardYieldFactor`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

The contract does not bind labour, machines or work orders. The only coupling
to other systems is pollination at flowering/harvest and the beekeeper fallout
when a bloom spray is not coordinated.
