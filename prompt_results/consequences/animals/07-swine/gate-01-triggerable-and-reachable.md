# Gate 1 — Triggerable and reachable

Verdict: **Partial** (one chore path unreachable for swine).

| Trace field | Value |
|---|---|
| Public tool/action | `buy_livestock`, `manage_livestock` (feed/water/sell/breed), `perform_species_chore`, `apply_mineral`, `send_to_processing`. Schemas not re-read. |
| Registration / availability | `registerSpeciesDetail` uses `detailKindFor`; swine has **no branch** and returns `null` (species-husbandry.ts:265-272). |
| Handler | `species-husbandry.ts#performSpeciesChore` (:275) returns `WRONG_SPECIES` when `kind === null` (:288-289) — this fires for swine **before** the `mortality_pickup` (`species:'any'`) exemption at :290. |
| Engine mutation | rearing/ration/manure via `livestock-tick.ts#advanceHerdForTick` (:729) (not re-read); `grazing.ts#penManureKgPerDay` (:595). |
| Scheduler / Night | `livestock-tick.ts#advanceHerdForTick`; `livestock-breeding.ts#advanceHerdGestation` (:241). |
| Persisted state | `HerdState.conditionScore/healthPct/avgWeightKg/disease.quarantined/rations`, manure storage. |
| Observation | `get_herd_status`, `herdRationStatus` (:1534), sale-gate codes. |
| Recovery | thin, feed/water repair, ration correction, vet, cleanup, cull. |
| Buyer / disposal | `livestockSaleGate` (:405), `processorDeliveryAcceptance` (livestock-processing.ts:964). |
| Ledger / NAV | `postLedgerEntry`; `computeNav`. |
| Exact symbols | `detailKindFor` (:265), `performSpeciesChore` (:275), `swineCarcassGradeForHerd` (livestock-processing.ts:382). |
| Evidence class | **source-verified** for the unreachable chore; other wiring **not re-probed**. |

This is a concrete reachability defect: `mortality_pickup` advertises `species:'any'` but a
swine herd can never claim it through this tool. See findings P-01.
