# Stage 6 — Sale

## Intended behavior

The elevator should disposition wet grain by moisture (accept/dry/reject), apply moisture shrink, drying fees, grade and mycotoxin dockage, and settle a dry lot to cash. `lat.md/marketing-channels#Marketing channels#Elevator and freight` names `elevatorMoistureDisposition` for wet grain and `buildSettlementTicket`/`elevatorSettlementCents` for pricing; `lat.md/crop-operations#Crop operations#Hauling and storage` says `estimateDrying` handles moisture at settlement.

## What works now

- Moisture rejection is live on `sell_spot`. With the seed-1 harvested lot at 35% moisture, `sell_spot {crop:'corn', lotId, quantity, scheduleHaul:true}` returned `ELEVATOR_REJECTED` with `severeMoistureGatePct: 22`, `enablingTool: 'manage_storage'`, `action: 'dry_batch'`, `targetMoisturePct: 15` (`src/farmbench/tools/registry/markets.ts:354-376`; probe). A 25% wet lot was also rejected (wet-holding probe). The gate comes from the catalog (`elevator_severe_moisture_pct`: corn 22, soybean 18).
- The pure classifier is correct: `elevatorMoistureDisposition(moisture, dryingGate, severeGate)` returns `accept|dry|reject` (`src/farmbench/engine/elevator.ts:312-334`) and is used by buyer-offer ranking (`elevator.ts:447`).
- Dry grain settles to cash. After `dry_batch`, `sell_spot` returned `priceCentsPerUnit: 452`, `effectivePriceCentsPerUnit: 443`, `grade: 'US No. 2'`, `mycotoxinRisk: 0`, `grossRevenueCents: 454,961`, `frictionCents: 10,383`, `netRevenueCents: 444,578`, with `dryingFeeStatus: 'not_required'` and a cash delta of +444,578c (probe).
- `settle_elevator` builds an itemized ticket. With an injected 800 bu corn lot @20%, it returned `paidQuantity: 746`, `priceCentsPerUnit: 405` (grade-discounted from 460), `dryingFeeCents: 32,000`, `shrinkQuantityBu: 54`, `gradeDiscountCents: 36,256`, `netRevenueCents: 270,130`, and a ticket with `gross`, `moisture_shrink`, `drying_charge` lines (`src/farmbench/tools/registry/logistics.ts#settle_elevator:528-576,621-872`; `src/farmbench/engine/elevator.ts#buildSettlementTicket:716-759`; probe). Caller price marks are ignored (`ignoredArgs: []`).
- Scale shrink, cracked-grain dockage, bin-mixing dockage, inspection defects, and queue cost are published as ticket lines (`elevator.ts:731-743`), consistent with the v3 elevator-matrix re-analysis.

## What is broken or missing now

1. **`settle_elevator`'s live lot path kills the run.** A lot with `storageStructureId:'elevator'` settles correctly, but the next `end_phase` throws `TypeError: inventory lot L-WET-1 references missing storage elevator` because the canonical opening has no `elevator` structure (`src/farmbench/engine/state/invariants.ts#assertStorageAssignments`; probe; same root cause as v3 elevator-matrix F-01). The shipped scripted driver avoids it by selling through `sell_spot(scheduleHaul:true)`, which is why the suite stays green.
2. **The `dry` disposition is not charged on the `sell_spot` path in the way the docs imply.** In the 20% `settle_elevator` probe, the ticket charged a 32,000c drying fee and 54 bu shrink. `sell_spot` charges `dryingFeeCents` only when the lot is within the drying gate and uses catalog bands (`markets.ts:350-420`); the two paths price the same wet lot differently. An agent comparing routes sees inconsistent moisture economics.
3. **No pre-truck disposition preview.** `get_elevator_matrix`/`rank_haul_destinations` are not registered (`UNKNOWN_TOOL`, probe), and `get_elevator_slots` reads NPC arena data, not the farm's lot moisture. The agent learns `ELEVATOR_REJECTED` only by attempting the sale.
4. **Mycotoxin index is a sale-time number, not a pre-sale warning** (stage 5), and the 20 C ambient is fixed (`markets.ts:427-434`).
5. **Elevator settlement does not use on-farm drying state.** A lot dried on-farm with `dry_batch` reaches 15% and avoids elevator fees entirely (probe), which is the correct incentive, but there is no tool that shows the trade-off between paying on-farm fuel/cost (currently uncharged, stage 3) and elevator drying fees.

## Exact fixes

- Add a canonical receiving structure with `id: 'elevator'`, `capacityUnit: 'bu'` to the opening scenario, or add an `atElevator: true` lot flag exempt from `assertStorageAssignments` and checked by `settle_elevator`. Add a dispatcher regression test: dry → schedule delivery → haul → advance day → settle → no throw and a cash increase.
- Unify the wet-grain price path: have `sell_spot` and `settle_elevator` both call a shared `settleWetLot` that uses `elevatorMoistureDisposition`, profile drying fee/shrink bands, and `buildSettlementTicket`, so the same lot nets the same amount by either route (with a documented handling-fee difference if intentional).
- Register a read-only `get_elevator_matrix` tool wrapping `rankHaulDestinations` plus a `buildSettlementTicket` preview for a named lot, and surface `ELEVATOR_REJECTED` as an observation alert with `enablingTool: 'manage_storage'` before the agent spends an evening round on a doomed sale.
- Source the mycotoxin grain temperature from the bin-air seam (stage 4) and publish the resulting index in the preview.
