# Gate 2 - Immediate and stateful

Prompt `07-swine` | Evidence: **source-verified** | No runtime probe.

## Trace tuple

- **Public tool/action**: `manage_livestock action=feed|water|breed|treat|microclimate|...`;
  `husbandry_task`; `buy_livestock`; `send_to_processing`; `cull_livestock`.
- **Schema**: `buy_livestock`'s explicit TypeBox schema; the other entries are open records
  validated by the dispatcher's closed-domain schema (`runner/tool-validation.ts#validateToolArgs`).
- **Availability**: livestock domain present (`hasDomain(state,'livestock')`).
- **Handler**: `registry-livestock.ts#manageLivestock` and the layered handlers listed in gate 1.
- **Engine mutation**: the first persisted mutation of each trigger:
  - feed -> inventory lot debit, `HerdState.feedReserveKg`/`feedReserveValueCents`,
    `feedLot.components`, `feedQuality`, optional `bunkCmPerHead`, `lastRationChange*` on an
    abrupt switch, and a `care.lastFed*` stamp (`registry-livestock.ts#feedLivestock`,
    `care.ts#recordCareTask`).
  - water -> `waterReserveL` up to one current-day need, `waterQuality`, `care.lastWaterCheck*`
    (`registry-livestock.ts#waterLivestock`).
  - breed -> `breeding {status:'bred', daysBred:0, species:'sow'}` plus a forecast-only
    `parturition` row (`registry-livestock-husbandry.ts#breedLivestock`).
  - treat -> `treatments[]`, `treatmentPrecision[]`, optional per-animal withdrawal stamps
    (`#treatLivestock`).
  - microclimate -> `creepZoneWarmed`/`brooderTempC`/`predatorProofed`/`ventilationAirflowHours`
    with a 2,000-5,000 c fee (`#microclimateLivestock`).
  - Night -> `disease`, `breeding.daysBred`, `head`, `healthPct`, `conditionScore`,
    `tickMortalityDebt`, `manureKg`, movements, ledger (`livestock-tick.ts#advanceHerdForTick`,
    `livestock-tick-helpers.ts#settleMortality`).
- **Scheduler/Night caller**: livestock tick (all phases; Night branch), then finance Night for
  manure storage and disposal.
- **Persisted state**: all of the above on `HerdState`; cash and inventory through the ledger.
- **Observation**: `get_herd_status`, observation alerts, sale-gate codes.
- **Recovery action**: the mirror action (feed/water, creep warmth, treat/vet, clean, cull).
- **Buyer/disposal gate**: `livestockSaleGate`, `processorDeliveryAcceptance`.
- **Ledger/NAV settlement**: `postLedgerEntry`; `computeNav` values the herd at `valueCents`.

## Gate verdict

**PASS.** Every trigger tested in this audit lands on persisted state before any readout:
a feed writes reserve + ration stamp, a water fill writes reserve + quality, a breed writes the
breeding clock, a farrow writes head + `lastFarrowing` + colostrum, a disease hit writes
`disease/quarantine`, and a mortality settlement writes head, debt and a death movement.

Caveats (source-verified):
- `manage_livestock action=water waterAction=treat` posts its ledger cost but writes no water
  quality change, so its immediate effect is cash only (SW-04).
- The swine manure handling wage is posted only when pre-tick cash covers it; otherwise nothing
  is persisted - no payable, no notice (SW-09).
