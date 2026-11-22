# Stage 1 — Orientation

The agent must see breeding readiness, body condition and gestation state, and the pipeline from service to weaning, before it can manage a calf crop. `lat.md/livestock-systems#Genetics and breeding` and `lat.md/nutrient-herd-detail#Body condition and hazards` are the design anchors; `lat.md/livestock#Herds` promises herd care status without hidden truth.

## Intended behavior

`[[src/farmbench/engine/observe.ts#buildObservation]]` should publish the herds plus enough breeding, condition and calving-timing information for an agent to plan service and neonatal cover. `[[src/farmbench/engine/livestock-depth.ts#bodyConditionScore]]` and `[[src/farmbench/engine/livestock-depth.ts#bcsTrend]]` model condition and its direction; `[[src/farmbench/tools/registry/foundation.ts]]` exposes `get_herd_status`, `get_observation` and `get_herd_guide` as the discovery surface.

## What works now

- `get_observation` succeeds and returns `herds`, `opportunities`, `alerts`, `deadlines`, `notices`, `cashFlow`, `readiness` and other views. Seed-1 opening cash is 10,000,000 cents and opening NAV 26,586,000 cents.
- `get_herd_guide` is exposed and returns housing/husbandry guidance rows with provenance.
- `get_herd_status` is the rich read: it returns `conditionScore`, `breeding` (status/daysBred), `colostrum` (`windowOpen`, `reserveL`, `calvesFed`, `calvesMissed`, `ageDays`), `minerals`, `standstill`, `care` and `feedQuality`/`waterQuality`. Probe on a bought bred herd returned `windowOpen:false, reserveL:0` before birth and `windowOpen:true, reserveL:2, ageDays:1` after.
- Condition scoring is live: `bodyConditionScore` is called by the Night tick (`src/farmbench/engine/livestock-tick.ts:695`) and `bcsTrend` by `get_herd_status`/animal-care (`src/farmbench/tools/registry/animal-care.ts:511`, `:574`).
- A bought bred herd is visible immediately: `buy_livestock { speciesId:'beef_cow_calf', head:10, daysBred:282 }` produced `breeding:{status:'bred', daysBred:282, species:'cow'}` on `H-002`.

## What is broken or missing now

- **The main observation does not show the reproductive pipeline.** Its `herds` entries carry only `id`, `speciesId`, `head`, `feedReserveKg`, `healthPct`, `waterReserveL` and `productUnits` — no breeding status, daysBred, condition, colostrum window or weaning state. The agent must know to call `get_herd_status` separately; nothing in `alerts`/`opportunities` names breeding as a lever (CW-01 orientation gap).
- **No "pipeline from service to weaning" view exists.** There is no observation field or tool that lays out service → conception → gestation → calving → colostrum → weaning → sale for a herd. Calving-due alerts exist (Stage 4) but only inside a 14-day window.
- `get_herd_status` exposes `calvingIntervalDays` and `daysOpen` but, for a bought-bred herd, `daysOpen` was `null`; the readiness framing is generic rather than calf-crop specific.

## Exact fixes

1. Extend the `herds` projection in `[[src/farmbench/engine/observe.ts#buildObservation]]` (around `src/farmbench/engine/observe.ts:700-722`) to include `breeding`, `conditionScore`, `colostrum.windowOpen/reserveL/ageDays` and a `calvingDue` block for every herd, not only bred ones with a scheduled item.
2. Add a read-only `get_calf_crop_pipeline` tool (or a `focus:'reproduction'` option on `get_herd_status`) that returns, per herd: open/bred status, daysBred/gestation-days-remaining, sire weight on record, colostrum reserve/window, and surviving head — so the agent can see the whole chain in one call.
3. Add a `reproduction` opportunity in `[[src/farmbench/engine/observe.ts#buildObservation]]` naming `manage_livestock action=breed` / `get_herd_status` with prerequisites, analogous to the existing `poultry` and `crop` opportunities.
