# Stage 4 - Reopening

Stage question: does trafficability follow the retained water so field work is genuinely delayed?

## What works

- Trafficability is read from soil water against the soil's capacity band (`src/farmbench/engine/soil.ts#isTrafficable`), and retained water raises soil water, so a controlled/blocked outlet delays reopening by construction (`src/farmbench/engine/soil.ts:525-560`).
- Drainage itself improves reopening: `drainageTrafficabilityGain` scales with the effective coefficient (max 0.25 design gain) and `tileReopensField` decides whether today's saturation excess clears within the drainage capacity (`src/farmbench/engine/tile-drainage.ts:368-430`).
- A blowout or blocked outlet cuts the gain sharply (`tile-drainage.ts:399-410`), so a broken outlet delays work more than a healthy one.
- Work windows and field operations read the same soil-water state, so a delayed reopening translates into blocked fieldwork rather than a cosmetic flag (`src/farmbench/engine/work-windows.ts`; `src/farmbench/engine/soil.ts#soilTrafficabilityReason`).
- Frozen soils never reopen, tiled or not (`tile-drainage.ts:391-392`).

## What is broken or missing for an AI agent

- **The trafficability gain uses the frozen 0.35 retention, not the growing one** (DR-2): after 30 days of a controlled outlet, the agent is told the retained share is 0.6, but the gain and reopen check still price 0.35 (`src/farmbench/engine/tile-drainage.ts:8-18`, `368-430`).
- **A blocked outlet's delay does not grow with time blocked** (DR-1): the 0.25 derate is constant, so a 1-day and a 30-day block reopen identically.
- **No projection of "when will the field reopen".** The agent gets a boolean/verdict and the current water, not a days-to-trafficable projection from the retained water and expected weather; planning a pass is guesswork.
- **The Night pond-depth advisory ignores retention** (DR-3), so the number the agent uses to judge surface water can be optimistic.

## Verdict

Trafficability follows the water and fieldwork is genuinely delayed, but the timing authority is the frozen retention and the blocked delay is age-blind.
