# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/23-forage-hay-enterprise-farmer.md` §3.1 asks for `manage_forage status`, field/crop status, a weather forecast and `get_profit_levers` so the agent can plan a cut.

## Current state

**Works (source-verified, runtime not re-probed).** `manage_forage status` publishes forage bands, target moisture, cure advice and lab turnaround (`src/farmbench/tools/registry-work-order-forage.ts:43-125`, with `cureAdvice` at `:120`; S10b). `get_crop_guide` and `get_field_status` expose field/crop state (`src/farmbench/tools/registry/observability.ts:172-261`). `get_weather_forecast` returns daily forecasts with confidence bands (`src/farmbench/tools/registry/observe.ts:421-481`). The forage profit lever is advertised (`src/farmbench/engine/profit-opportunities.ts`, S10a).

**Broken/missing.** F2: the activation gate builds capabilities from the whole catalog (`src/farmbench/tools/registry-work-order-activation.ts:563-567`), so the read-side fleet picture can overstate what the owned machines can do. The forage lever only fires for a planted forage stand, not the working bare-field mow (S7 residual).

## Fix

Gate capabilities on owned machines; widen the lever to any `standCanBeCut` field. See F2/S7 in `findings-and-fixes.md`.

## Verdict

Orientation reads are available and informative; the advertised capability/lever can overstate what is actually reachable.
