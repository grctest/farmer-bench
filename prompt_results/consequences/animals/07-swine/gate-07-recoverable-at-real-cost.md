# Gate 7 - Recoverable at real cost

Prompt `07-swine` | Evidence: **source-verified** | No runtime probe.

## Trace tuple

- **Public tool/action**: `manage_livestock` (`feed`, `water`, `treat`, `call_vet`,
  `microclimate`, `shelter`, `remove_manure`, `clean_incident`, `remediate_pen`,
  `pen_cleaning`, `depopulate`, `sell`), `husbandry_task`, `cull_livestock`,
  `manage_herd_work`, `manage_manure`/`apply_manure`, `quarantine_herd`.
- **Schema**: see gate 1.
- **Availability**: livestock domain; manure tools in field work.
- **Handler/engine**: `care.ts#recordCareTask`, `care.ts#careTaskClaimedThisTick`/
  `#careTaskClaimedThisDay`, `livestock-husbandry.ts#applyPenRemediation`,
  `registry-livestock.ts#cleanIncidentLivestock`/`#remediatePenLivestock`,
  `registry-livestock-husbandry.ts#treatLivestock`/`#microclimateLivestock`,
  `livestock/call-vet.ts#callVetLivestock`, `livestock-storage.ts#drawManureFromStorage`.
- **Scheduler/Night caller**: care and health effects settle at Night; paid actions post cash
  immediately through `postLedgerEntry`.
- **Persisted state**: care stamps, treatments, disease, health, head, manure mass, storage level.
- **Observation**: care status and notices clear or change as the stamps are written.
- **Recovery action and cost (source-verified)**:
  - feed/water: `husbandry_task` costs 0 cash but consumes a ration lot (inventory-backed) and
    credits at most one day of reserves; `manage_livestock feed` buys from owned lots.
  - creep warmth: `microclimate creepZoneWarmed=true` costs 2,000 c on change.
  - shelter: `shelter` sets open/windbreak/shelter/barn (barn halves heat and cuts cold to 0.1x).
  - vet: `husbandry_task vet` 15,000 c and +5 health; `call_vet` posts the vet fee and clears
    disease/quarantine through a script.
  - pen: `pen_cleaning` 1,200 c and +0.5 health; `remediate_pen` 3,500 c; `clean_incident`
    posts the per-point incident charge.
  - thin: `manage_livestock sell` or `cull_livestock` removes head at the cull/auction value.
  - manure: `remove_manure` pays the handling economics and clears stored kg; `apply_manure`
    moves it to a field; `manage_manure` registers storage/compost/haul.
- **Buyer/disposal gate**: sale gate re-reads after recovery; a treated herd stays withdrawn
  until the withdrawal clock lapses.
- **Ledger/NAV settlement**: every paid recovery posts once through the ledger; health/gain
  recovery is bounded by the care specs.

## Gate verdict

**PASS with caveats.** Every listed recovery is reachable, priced from engine state, and
bounded. Retry guards are real: `careTaskClaimedThisTick` stops a same-tick double claim, the
same-day guard caps health recovery at one day's credit, `microclimate` charges only when the
value changes, manure storage overflow marks once per facility, and disposal compounding uses
per-night keys.

Caveats (source-verified):
- `waterAction=treat` charges `max(1,200, 12 x head)` and changes no water quality - a repeatable
  paid no-op (SW-04).
- `remove_manure`'s cost basis is the caller's `storageDays` (default 30), not the mass removed,
  so the same 150 kg can cost 30 days of handling (SW-05).
- `husbandry_task` guards one claim per task per **phase** (`careTaskClaimedThisTick`), while the
  health delta is capped at one claim per **day** (`careTaskClaimedThisDay`). A repeat of the same
  task in a later phase of the same day therefore posts the task's cash cost again with zero
  further health recovery. This is documented as intentional ("a same-day repeat still stamps the
  ledger but grants no further recovery"), but it is a repeatable cash drain for
  `vet`/`vaccinate`/`pen_cleaning` (up to four full charges per day); the fix is to refuse the
  repeat before `payCost` when the day guard already holds, or to charge only the marginal cost.
