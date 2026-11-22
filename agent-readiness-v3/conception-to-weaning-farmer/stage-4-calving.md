# Stage 4 — Calving

Dystocia risk modelling and birth-assistance economics are the calving-stage edge. `lat.md/livestock-systems#Welfare and husbandry` names `[[src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving]]`; `[[lat.md/livestock-systems#Genetics and breeding]]` frames the due date.

## Intended behavior

`dystociaAtCalving` should price sire/dam size mismatch at a natural calving, with seeded calf loss and dam damage; `assist_birth` should be a paid, skill-aware intervention; the observation should warn when calving is near.

## What works now

- Calving is real and in-year (Stage 3). At the first Night a bred herd reopened, added head, wrote a `birth` movement, and banked a colostrum reserve (`src/farmbench/engine/livestock-tick.ts:994-1016`).
- Dystocia logic is correctly wired when data exists: `dystociaAtCalving` (`src/farmbench/engine/livestock-husbandry.ts:373-416`) is called at `livestock-tick.ts:378-387` on `calved && herd.breedingInputs?.sireBirthWeightKg !== undefined`; it uses `dystociaRisk` (`src/farmbench/engine/livestock-ration.ts:473-511`) and returns calf loss + dam damage or a vet notice. Probe: `manage_livestock action=breed sireBirthWeightKg=60` stored the weight and returned a `dystociaSeverity`/`dystociaNote` advisory.
- `assist_birth` is a paid handler (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:607`, fee posted at `:700-706`) with a vet-cost ledger entry, calf-loss and dam-health effects.
- Calving alerts reach observation: `calving:<herd>:due` fires within 14 days of the due date ("check colostrum and housing") and `calving:<item>:scheduled` for parturition items (`src/farmbench/engine/observe.ts:1818-1853`).

## What is broken or missing now

- **Dystocia is unreachable for this persona.** The risk function returns the calm path whenever `herd.breedingInputs?.sireBirthWeightKg` is undefined (`livestock-husbandry.ts:387-388`). A bought-bred herd has no sire weight, and supplying one at `breed` is mate selection — explicitly out of the persona's scope. No dystocia alert reaches `buildObservation`; the only advisory is inside the `breed` tool response. (CW-05.)
- **Assisted births bank zero colostrum.** `assistBirthLivestock` calls `recordHerdBirth` with only `(herd, clock)` — no reserve argument (`registry-livestock-husbandry.ts:708-723`) — unlike the Night tick which passes `birthGain × COLOSTRUM_LITRES_PER_CALF` (`livestock-tick.ts:994-998`). The one calving the agent can actively cover therefore leaves nothing to feed (CW-08).
- **Bought-bred herds have no `parturition` scheduled item** (no service event was recorded), so the `calving:...:scheduled` deadline never appears for them; only the bred-state alert covers the event (CW-09).
- **Birth assistance has no condition/health feedback into the fee or success odds beyond the seeded draw;** the economics are a flat fee rather than a risk-priced decision.

## Exact fixes

1. Derive a default sire birth weight from the herd species/catalog at purchase so `dystociaAtCalving` is reachable without mate selection, or expose a `sireBirthWeightKg` argument on `buy_livestock` for bred purchases.
2. Add a `DYSTOCIA_RISK` / `CALVING_ATTENTION` alert in `[[src/farmbench/engine/observe.ts#buildObservation]]` that names `assist_birth` and the estimated risk, rather than only returning it in the `breed` tool payload.
3. Change `assistBirthLivestock` to pass the colostrum reserve: `recordHerdBirth({...}, state.clock, calfLost ? 0 : COLOSTRUM_LITRES_PER_CALF)` at `registry-livestock-husbandry.ts:708`, mirroring `livestock-tick.ts:997`.
4. Create a `parturition` scheduled item (or a `calvingDue` field) on `buy_livestock` when `daysBred` is supplied, using `gestationDays - daysBred` as the due day.
