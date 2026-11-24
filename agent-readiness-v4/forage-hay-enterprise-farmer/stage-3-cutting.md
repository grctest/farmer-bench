# Stage 3 — Cutting (v4)

## Intended behavior

`prompts/23-forage-hay-enterprise-farmer.md` §3.3 asks for `manage_forage` cut actions / `beginForageCut`, forage work-order creation, weather gating and cut timing.

## Current state

**Works (source-verified, runtime not re-probed).** Forage work orders activate, bind and settle into windrows (S1). `standCanBeCut` (`src/farmbench/engine/forage.ts:61-65,211-212`) prevents cutting an incompatible stand while still allowing the bare-field mow path. The forage early return in crop-completion prevents duplicate crop-settlement failures (S4).

**Broken/missing.** S8: `manage_forage {action:'schedule'}` (`src/farmbench/tools/registry-work-order-forage.ts:43-67`) has no `forecastWeather` or trafficability gate, so a cut can be booked immediately ahead of rain. The nightly cure then adds moisture and reduces quality (`src/farmbench/engine/forage.ts:276-286` region), and the seed-1 window historically never reaches the 18% target moisture. F2: activation capability is catalog-wide (`:563-567` of `registry-work-order-activation.ts`), so an unowned forage machine can still make the order bookable.

## Fix

Gate mow scheduling on the 3-day forecast, publish a `cutWindow`/`salvageEligible` hint, and restrict capability checks to owned machines. Exact fixes in `findings-and-fixes.md`.

## Verdict

Cutting is reachable and settles, but the agent is not warned about bad weather and the capability gate is optimistic.
