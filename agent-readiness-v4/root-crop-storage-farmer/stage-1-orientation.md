# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/24-root-crop-storage-farmer.md` §3.1 asks for `get_field_status`, `get_crop_guide`, soil/pH view and `get_profit_levers`.

## Current state

**Works (source-verified, runtime not re-probed).** `get_field_status` exposes blight pressure, crop quality, field history and `plowRequiredNext` (`src/farmbench/tools/registry/observability.ts:237-247`; RC5), plus soil N/P/K/pH (`:178-186`). `get_crop_guide` publishes stages, GDD targets and bulletin guidance (`:640-719`). The root storage profit lever is advertised (`src/farmbench/engine/profit-opportunities.ts`, RC3). The v3 `get_soil_status` alias and prompt `lotId` cheat-sheet remain present (RC7).

**Broken/missing.** No orientation defect remains for this persona. RC8b's `sell_product` redirect is a sale-stage issue, not an orientation one.

## Fix

None required.

## Verdict

Orientation is exposed and carries the root-relevant blight/rotation/soil state.
