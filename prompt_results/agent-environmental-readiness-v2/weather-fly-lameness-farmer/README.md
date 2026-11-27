# Weather-fly-lameness farmer — agentic readiness audit (v2)

## Verdict

**Partially ready.** The husbandry mechanics are now live and consequential: the footbath stamp is state-backed, health recovery is debt-aware, fractional mortality accumulates, and shear relief is stamped by `husbandry_task shear`. The remaining core gap is **perception and proof** — fly/lameness/shear pressure never enters `buildObservation` or per-herd tool views before penalties land, and no scenario driver or NAV counterfactual publishes a profitable result for this lens.

## Lens and scope

An AI agent plays a fixed-seed (`--seed 1`) 365-day season through the public tool surface, tracking hot months for fly-strike, wet months for footbath/lameness, timing shearing for heat/fly relief and keeping barn hygiene high. Breeding, ration formulation and marketing are out of scope except where they directly interact with husbandry. No live model provider was invoked. Design intent: `lat.md/livestock-systems.md` (Welfare and husbandry), `lat.md/environmental-systems.md` (Worker safety/hygiene obligations), `lat.md/nutrient-herd-detail.md` (Body condition and hazards), `lat.md/weather.md` (Daily weather), `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/simulation.md`, `lat.md/scoring.md`, plus root `README.md`.

## Stage documents

| Stage | File | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Hot/wet weather and climate reads work; no fly/lameness/shear pressure in observation. |
| 2. Fly pressure | [stage-2-fly-pressure.md](stage-2-fly-pressure.md) | Hot-month strike penalty and 90-day `fly_control` window are live; relief not observable. |
| 3. Lameness pressure | [stage-3-lameness-pressure.md](stage-3-lameness-pressure.md) | Wet-day penalty is now releasable via a real 21-day footbath stamp; hygiene does not feed lameness. |
| 4. Shearing | [stage-4-shearing.md](stage-4-shearing.md) | `husbandry_task shear` stamps relief and credits wool; 120-day sheep-gated window is real. |
| 5. Hygiene | [stage-5-hygiene.md](stage-5-hygiene.md) | Paid `checkBarnHygiene` mutates bedding/pests and feeds disease, not lameness. |
| 6. Condition | [stage-6-condition.md](stage-6-condition.md) | Health penalty and condition drift are live; recovery no longer swamps them. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Consequences reach cash via product/welfare/mortality, but no lens driver and seed 1 loses money. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes. |

## Key source symbols

- `src/farmbench/engine/livestock-husbandry.ts`: `programmePenalties` (:535), `shearReliefActive` (:1269), `SHEAR_HEAT_RECOVERY_SHARE` (:1262), `footbathOrdinalFor` (:110), `recordFootbath` (:133), `herdDiscipline` (:148).
- `src/farmbench/engine/livestock.ts`: `updateLivestock` debt-aware recovery (:263-271), event wiring (:328+).
- `src/farmbench/engine/livestock-tick.ts`: `adjustedHealthPct` (:284), discipline application (:547-575).
- `src/farmbench/engine/livestock-tick-helpers.ts`: fractional mortality debt (:437-455).
- `src/farmbench/engine/predation.ts#checkBarnHygiene` (:407).
- `src/farmbench/engine/observe.ts#buildObservation` (:667, herd projection :1283).
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.

## What works

`programmePenalties` reads the real footbath ordinal and flying window; `fly_control` sets a 90-day window; shear relief halves heat-intake loss and eases sheep strike; husbandry health penalties are applied and suppress +0.25/tick healing; mortality accumulates fractionally.

## What is broken

No fly/lameness/shear/footbath fields in `buildObservation` or `herdDecisionProjection`; husbandry/pickup/thermal notice codes are absent from `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1407`); `checkBarnHygiene` cannot relieve lameness; `dip_footbath`'s `chemical` argument is absent from the closed schema; `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6`) omits husbandry; NAV prices `herd.valueCents` (`scoring.ts:392-395`) not health/condition; seed 1 reference profit is −470,673 cents.
