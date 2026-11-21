# Stage 6 — Standing

This stage covers neighbour standing and counterparty reputation and their effect on future quotes: `get_reputation`, `get_community`, `adjustNeighbourStanding`, `adjustReputation`, and the reputation-adjusted contractor capacity. Intent is in `lat.md/community-welfare.md#Community standing` and `#Counterparty reputation`, and `lat.md/machinery-labor.md#Contractor capacity`.

## Intended behavior

- Neighbour standing responds to interactions and complaints, and shapes local access; counterparty reputation prices trust and terms and is earned through sale behavior (`lat.md/community-welfare.md#Community standing`, `#Counterparty reputation`:19-23).
- Contractor capacity available to the farm scales with its contractor reputation (`lat.md/machinery-labor.md#Contractor capacity`:47, `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct`:385).

## What works now

- `get_reputation` and `get_community` are live reads. On seed 1: seven neighbours at standing 50 (`get_community`) and counterparties `contractor`, `coop`, `elevator`, `landlord` plus per-neighbour entries at score 50 (`get_reputation`).
- `adjustReputation` (`src/farmbench/engine/reputation.ts#adjustReputation`:119) and `adjustNeighbourStanding` (`src/farmbench/engine/community.ts#adjustNeighbourStanding`:170) mutate real state. Community tools use both: donating product/cash raises neighbour standing and a `neighbourReputationKey` counterparty score; `file_complaint` lowers both (`src/farmbench/tools/registry/community.ts`:390-404, 435-448, 480-504).
- `share_equipment` raises neighbour standing by +5 and credits `custom_work` on a lend (`community.ts#share_equipment`:270-324).
- **Contractor capacity is now reputation-aware.** `contractorContext` reads `getCounterpartyReputation(state,'contractor').score` (`src/farmbench/tools/registry/machinery.ts#contractorContext`:84-88) and feeds it to `bookContractor`, which calls `reputationAdjustedContractorCapacityPct` (`contractor-capacity.ts`:327-340). `get_contractor_market` publishes the score. The helper scales capacity by `0.8 + score/250`, so a trusted farm sees more, a blacklisted farm less (`:385-400`). This closes v1/v2 F6 (F6 FIXED).

## What is broken or missing now

- **Late/failed custom work does not touch neighbour standing.** `record_ancillary_income` calls `adjustReputation(working, clientId, -standingHit, ...)` with the raw neighbour id (e.g. `neighbour-hansen`) (`src/farmbench/tools/registry/finance.ts`:2142-2151). Community interactions use `neighbourReputationKey(id)` = `neighbour:<id>` (`community.ts#neighbourReputationKey`:253-255). Probe: after a 3-day-late job on `neighbour-hansen`, `get_community` standing stayed 50 → 50, while `get_reputation` showed a *new* raw `neighbour-hansen` counterparty at score 35 and the `neighbour:neighbour-hansen` entry untouched. The standing hit therefore lands on a key community tools never read (NEW-3, Medium).
- **No custom-hire action affects the `contractor` reputation score that gates capacity.** `hire_contractor`, `cancel_contractor_booking`, `share_equipment` and `record_ancillary_income` never adjust the `contractor` counterparty. Probe: after a late job, `get_contractor_market.contractorScore` stayed 50. So the reputation-adjustment branch of contractor capacity is wired but unreachable from this persona's actions — a failed custom job cannot reduce the agent's future hiring capacity, and a good one cannot increase it (NEW-3, Medium; contradicts the prompt's "standing/reputation effects on future quotes").
- **`npcContractorCapacityPct` in observation is 0 on the plain opening** (stage 1, N2 PARTIAL), so the social/regional pressure readout is inert until a scenario seeds competitors.

## Exact fixes

1. In `record_ancillary_income`, call `adjustNeighbourStanding` with the validated `clientId` (the same -`standingHit` magnitude) and write reputation under `neighbourReputationKey(clientId)`, merging with existing community history instead of a parallel raw-id record (finance.ts:2142-2151; community.ts#neighbourReputationKey:253-255).
2. Add a `contractor` reputation consequence for custom-hire behaviour: e.g. a confirmed/honoured booking adds trust, a cancelled or failed custom job docks `getCounterpartyReputation(state,'contractor')`, so `reputationAdjustedContractorCapacityPct` can actually move for this persona. Publish the delta in `data`.
3. Either seed the competitor arena on the standard/custom-hire opening or drop `npcContractorCapacityPct` from the observation contract when the arena is empty (N2).
