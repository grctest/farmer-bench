# Stage 1 — Identity, role and reachability (flag the missing person ID)

## Scope
Confirm `COUNTERPARTY.elevator` is the reputation key exposed by `get_reputation`, that no named buyer person entity exists, that `spot_elevator` is provider-visible, `get_elevator_slots` is exposed, and `counterpartyKind` classifies the buyer correctly.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| `COUNTERPARTY.elevator = 'elevator'` and `elevatorStaff = 'elevator-staff'` | `src/farmbench/engine/reputation.ts#COUNTERPARTY` | source-verified |
| Both keys are pre-seeded at opening | `src/farmbench/engine/scenario.ts` (`...Object.values(COUNTERPARTY)`) | source-verified |
| `get_reputation` returns the key | `src/farmbench/tools/registry/community.ts#get_reputation` → `reputationReport` | source-verified |
| No named buyer person exists; only `buyer_contact_id: "elevator-staff"` on four channels | `src/farmbench/catalog/data/markets/markets.json` | source-verified |
| `buyerStaffView` synthesizes the display name `<channel name> buyer contact` | `src/farmbench/tools/registry/community.ts#buyerStaffView` | source-verified |
| `spot_elevator` is "Local elevator spot", slots morning/afternoon, provider-visible channel | `markets.json`, `buildSalesObservationSlices` | source-verified |
| `get_elevator_slots` registered once | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (order 137) | source-verified |
| Community navigation alias returns the same entry (not a duplicate) | `community.ts#communityElevatorSlotEntry` | source-verified |
| `counterpartyKind('elevator'|'elevator-staff') === 'buyer'` | `negotiation.ts#counterpartyKind` | source-verified |
| `counterpartyKind('spot_elevator') === 'unknown'` | `negotiation.ts#counterpartyKind` | source-verified |
| `get_elevator_slots` `day` arg is dropped from the generated read schema | `tools/registry.ts#readToolArgKeys`, `input-schema-fallbacks.ts` | source-verified |

## Gate trace

- **Exposed:** `get_elevator_slots` — one registry entry, domain `competitors`, phase `*`; `communityToolEntries` contains a navigation alias that resolves to the same entry. `spot_elevator` is a catalog channel surfaced in the observation. `get_reputation` (community, phase `*`) exposes both keys.
- **Reachable:** `availableToolsForState` admits `get_elevator_slots` (no prerequisite, no state gate). `get_reputation` admits `elevator`/`elevator-staff`. In a normal dispatcher run `state.competitors` exists (`createCompetitorSystem`), so slots are populated.
- **Executed:** handler is `invokeE2` → `elevatorSlotReport(state, day)`; the `day` filter is unreachable because the generated schema omits it (`ELEV-L1`).
- **Effective:** slot report carries `slots`, `capacityUnits`, `bookedUnits`, `farmBookedUnits`, `availableUnits`.
- **Observable:** `slices.elevator` publishes `slots`, `operatingHoursPerDay`, `deliverySlots`, `handlingCentsPerBu`, `freightCentsPerKm`, `enablingTool: get_elevator_slots`.
- **Settled/durable:** N/A (read tool).
- **Repeatable:** read-only; repeated calls are side-effect free.

## Verdict

**Partially functional.** Identity and reachability of the counterparty key, channel and slot tool are sound. The named-person gap is real (`ELEV-M1`), `spot_elevator` is not classified as a buyer by `counterpartyKind` (`ELEV-L2`), and the slot tool's `day` filter is unreachable (`ELEV-L1`).
