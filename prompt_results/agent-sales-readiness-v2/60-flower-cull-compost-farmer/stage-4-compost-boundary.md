# Stage 4: Compost boundary — The flower-cull-compost farmer

**Stage verdict: dead-missing.** Compost is real and mass-bounded, but its feedstock is stored herd/manure only — flower cull has no compost route.

## Intent from the design docs
`lat.md/environmental-systems.md#Manure storage and valorization` describes compost windrows and finished share.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/manure-storage.ts#buildCompostPile:691-735` requires `feedstockKg <= facility.levelKg` of a manure facility and sets `finishedKg = floor(feedstockKg * COMPOST_FINISHED_SHARE)` with `COMPOST_FINISHED_SHARE = 0.55`, `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60` (`:94-96`).
- **source-verified:** `#applyFinishedCompost` debits the windrow and returns nutrients; no caller passes a flower-cull lot id, so cull mass cannot enter a windrow.
- **runtime-probed:** no dispatcher tool accepts a flower-cull feedstock; the absence is source-verified and recorded as F-02.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe60.ts`
- Seed: `1`
- Observed ledger delta: cash 0; no flower-cull feedstock path probed
- Source symbols inspected: `src/farmbench/engine/manure-storage.ts#buildCompostPile`, `#COMPOST_FINISHED_SHARE`, `#COMPOST_TURNS_REQUIRED`, `#COMPOST_CURE_DAYS`, `#applyFinishedCompost`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
