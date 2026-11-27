# Stage 8 — Interaction with fields, herds, machines, and staff

**Stage verdict: Partially functional.** A booking consumes a real field and a later spray changes that field's crop/pest state, but the spray is applied to the whole field (`field.acres`) rather than the booked acreage, hired crew-days do not substitute for owned machine/operator, and the apiary gate is an efficacy haircut rather than a refusal on the contractor path.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Booking consumes a real `fieldId` and phase M/A/E | `machinery.ts:994-1009`, `:891`; `supplierId:fieldId` at `:1158` | source-verified |
| Later application changes only that field | `contractorBookingFieldEffect` looks up field by `supplierId` (`coop-system.ts:328-331`); `applySprayWorkOrderCore` maps exactly that field (`crop-operations.ts:470-473,530-531`) | source-verified |
| Booked `acres` vs applied `acres` | Night order uses `field.acres`, not the booking's acres (`coop-system.ts:342-346`); booking's acreage is not persisted on the item (`machinery.ts:1149-1159`) | source-verified |
| Hired crew substitutes for unavailable owned sprayer/operator | **No**: `field-work.ts:125` and `registry-work-orders.ts:1170-1173` require a runnable machine/operator; the Night path uses a fake `machineId:'CONTRACTOR'`/`operatorId:'CONTRACTOR'` without scheduler qualification (`coop-system.ts:300-303`) | source-verified |
| Downwind apiary / sensitive neighbour gates real application | On contractor path, pollinator coverage is only a 0.9 efficacy factor (`crop-operations.ts:620-635`); no `bufferMet`/neighbour refusal (`coop-system.ts:321-363`) | source-verified |
| Service distinct from `plant`, `till`, `harvest` | `opMap` `machinery.ts:1224-1235`; `coop-system.ts:287-295` maps service to operation; separate work-order effect kinds | source-verified |
| Owned sprayer wear/fuel for immediate hire | `machinery.ts:1330-1368` applies wear/fuel to a real machine when available; booking path has none | source-verified |
| No labour double-count | Contractor booking does not consume `state.labour` workers or crew hours; normal spray work order does via scheduler | source-verified |

## Full trace

**Public tool/action + exact schema.** `hire_contractor` fieldId/service/acres (CS-03 schema gap); `spray_field` fieldId/productId/rateLPerAcre; `manage_sprayer` for hygiene (`compliance-trade.md` documents the seam); `manage_bees` for pollinator notice. None of these advertises a `bookingId` binding argument.

**Registration/availability predicate.** See stages 1 and 6. No cross-tool prerequisite ties `hire_contractor` to `spray_field`.

**Handler.** Booking `machinery.ts:994-1009,1149-1159`; Night effect `coop-system.ts:321-399`; normal spray `registry-work-orders.ts:893-1207`.

**Engine mutation.** Booking appends scheduled item; Night settlement applies spray to the booked field via synthetic work order; normal spray creates a separate work order and consumes inventory. Chemical is consumed by `applySprayWorkOrderCore` (`crop-operations.ts:474-529`) regardless of whether the hired crew is qualified.

**Scheduler/Night caller.** Normal spray through scheduler (`scheduler/index.ts`); contractor spray through `labor-system.ts:606-611`. No shared capacity accounting between the two: contractor crew-days are not scheduler slots (`scheduler/capacity.ts` has no contractor term).

**Persisted state + invariants.** Field identity in `supplierId`; no persisted chemical/bookingId on the item. Invariants do not couple contractor bookings to fields' crop state.

**Observation/alert.** `get_machinery_status` shows machine readiness and contractor quotes side by side (`machinery.ts:206-303`); observation contractor view lists bookings without field (`observe-views.ts:2372-2384`). No alert for a booked field losing its crop before the window.

**Ledger/NAV settlement.** Contractor fee posts at Night (`coop-system.ts:480-492`); chemistry valuation posts through `crop_protection`/`inventory` (`crop-operations.ts:510-529`). Crop-quality change from the spray flows into `growingCropValueCents` at scoring (`crop-valuation.ts`, `scoring.ts:635`) — source-level, not probed.

**Findings:** CS-01 (Critical), CS-08 (Medium), CS-09 (Medium).
