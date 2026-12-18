# Gate 4 - Propagating

Prompt `07-swine` | Evidence: **source-verified** | No runtime probe.

## Trace tuple

- **Public tool/action**: `buy_livestock` (second herd), `manage_livestock feed` with a
  contaminated or abrupt ration, `apply_manure` / `manage_manure`, `send_to_processing`,
  `sell_product`.
- **Schema**: see gate 1.
- **Availability**: livestock domain; manure tools in the field-work domain.
- **Handler/engine**: `livestock-disease.ts#neighbourIntroductionMultiplier` (pen-to-pen and
  herd-to-herd disease pressure from every other herd with active severity, folded into
  `introductionMultiplier` in `livestock-tick.ts#advanceHerdForTick`);
  `livestock-movements.ts#transferMaterialVectorExposure` (contaminated feed lot -> herd marker
  plus farm-level `HealthEpisodeState`); `crop-zone-commit.ts#applyPenManureZoneSpread`
  (pen manure -> zone soil N/P/K via `grazing.ts#penManureZoneSpread`);
  `livestock-processing.ts#processorDeliveryAcceptance` (herd condition -> processor refusal);
  `livestock-sale-gate.ts#livestockSaleGate` (herd state -> every buyer).
- **Scheduler/Night caller**: livestock tick (disease, material vector), finance Night (manure
  storage), zone work-order commit (manure application).
- **Persisted state**: `disease` on every herd, `materialVectorEpisodeIds`, farm-level
  `HealthEpisodeState`, field soil nutrients, `compliance.manureApplicationRecords`,
  `processorSlotLedger`, buyer standing.
- **Observation**: `HERD_INFECTION`, `HERD_PREVALENCE`, `MATERIAL_VECTOR_EXPOSURE`,
  `MANURE_OVERFLOW`, `WATER_AVAILABILITY_LOW`, sale-gate codes.
- **Recovery action**: quarantining the index herd does not stop neighbour pressure; treat/vet,
  clean feed lots, spread manure legally, clean storage.
- **Buyer/disposal gate**: sale gate, processor acceptance, lot food-safety hold.
- **Ledger/NAV settlement**: field nutrient value through crop yield, fines and revenue.

## Gate verdict

**PARTIAL.**

Implemented propagation (source-verified):
- A diseased swine herd raises `neighbourIntroductionMultiplier` for every other herd on the
  farm (same premises weight 1, other 0.5, capped 1.5), so an outbreak can spread pen-to-pen
  across nights.
- A hazardous feed lot stamps a material-vector episode on the herd and the farm level, which
  blocks every sale outlet for the fresh-marker window.
- Stored pen manure can be applied to field zones, moving N/P/K into persisted soil and records,
  and unsafe applications record runoff/manure-window violations that escalate to a community
  complaint after repeat breaches (`tools/registry/manure.ts#applyManure`).
- A herd below the welfare floor is refused at the processor.

Not implemented (source-verified):
- **Shared water does not raise disease contact.** `livestock-disease.ts#withinHerdContactFactor`
  accepts `sharedWater`, and `advanceHerdDisease` forwards it, but no caller passes it
  (`livestock-tick.ts#advanceHerdForTick` omits it). Only pen contact factor is applied.
- **Manure overflow does not reach fields, water or neighbours.**
  `manure-storage.ts#advanceManureStorageNight` posts one overflow fine per marked facility and
  silently drops the clamped mass from the herd pool; there is no nutrient spread, water
  contamination, odour complaint or liability beyond the fine. Without a registered
  `manureStorage` facility, the herd pool simply accumulates with no overflow event.
- **No worker-mediated spread.** Hands/equipment are not vectors; sepsis is per-herd state.

## Snowball chain (worst case, source-derived)

One neglected pen (water frozen, no feed, pen uncleaned) -> `healthPct` falls -> condition falls
-> `deriveClinicalSick` blocks sale -> disease hazard rises with density -> `advanceHerdDisease`
infects and quarantines -> `neighbourIntroductionMultiplier` lifts infection odds in the next pen
-> prevalence raises mortality -> deadstock blocks the sale gate -> disposal compounding fines
accrue nightly -> a processing load is refused or grades C. Each step is an existing symbol;
the missing links are the shared-water and manure-overflow paths above.
