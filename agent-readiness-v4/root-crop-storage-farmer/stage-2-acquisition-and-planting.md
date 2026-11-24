# Stage 2 — Acquisition and planting (v4)

## Intended behavior

`prompts/24-root-crop-storage-farmer.md` §3.2 asks for `order_input` seed, `plant_field`, rotation spacing and soil preparation.

## Current state

**Works (source-verified, runtime not re-probed).** Seed ordering and planting settle through the standard work-order path. Rotation disease inoculum is checked at planting with a `rotation_interval_short` warning (`src/farmbench/tools/registry-work-order-planting.ts:119`; RC5). Root crops now receive a hard `COLD_SEEDBED_ZERO_YIELD` refusal with a predicted germination value and `advice: wait for soil temperature...` (`src/farmbench/tools/registry-work-order-planting.ts:744-762`; NEW-2), so a cold seedbed no longer silently zeroes yield. Source-verified, runtime not re-probed.

**Broken/missing.** None in this stage. The generic warning-only cold-seedbed path for non-root crops is documented elsewhere (planting-window scenario PW-03) and is outside this persona's potato/beet focus.

## Fix

None required.

## Verdict

Acquisition and planting are reachable, rotation-aware and now fail closed on a cold seedbed.
