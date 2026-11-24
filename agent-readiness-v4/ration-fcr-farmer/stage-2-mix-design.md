# Stage 2 — Mix design (v4)

## Intended behavior

`prompts/49` §3.2 requires species rations, TMR components and mix scoring against phase needs, with honest physical consumption.

## Current state

**Works — RF-3 FIXED.** `evaluateRation`/`SPECIES_RATIONS`/`TMR_COMPONENTS` are wired into the feed handler and night tick (`src/farmbench/engine/livestock-ration.ts:53-98,175-227`, `livestock-husbandry.ts:145-159`); `mix_tmr` composes a real `tmr-ration` lot (`src/farmbench/tools/registry/inputs.ts:365-503`). Probe: `components`, `rationId`, `phase`, `grainLotId`, `proteinLotId`, `mineralLotId`, `heatedWater` and others are present in published schemas for `manage_livestock`, `manage_water`, `mix_tmr`.

**Broken/missing — RF-2 still-open (High).** `feedLivestock` builds `components` from the caller's list plus the one lot's product and scores it (`src/farmbench/tools/livestock/registry-livestock.ts:342-375`), but only debits that one lot by `quantityKg` (`:452-461`) and reports `rationComplete` (`:531-532`). A caller can declare a complete mix while consuming a single lot — the strategy's core mechanic is still declarative.

## Fix

Debit proportional quantities from every component lot (with availability checks) and return `consumedComponents`, or require a composed `tmr-ration` lot.

## Verdict

Mix scoring is real and now discoverable, but the mix itself is still asserted rather than physically assembled.
