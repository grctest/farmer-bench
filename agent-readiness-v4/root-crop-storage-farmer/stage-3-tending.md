# Stage 3 — Tending (v4)

## Intended behavior

`prompts/24-root-crop-storage-farmer.md` §3.3 asks for `spray_field` with label/REI gates, blight pressure, `scout_field` and irrigation.

## Current state

**Works (source-verified, runtime not re-probed).** `fungicide-blight` exists with a potato-only label and a crop-indexed label table (`src/farmbench/engine/application-constraints.ts:573,590`; RC6). `scout_field` now publishes the cure-driving `blightPressure` labelled `blight_cure_model` (`src/farmbench/tools/registry/field-work.ts:673`; NEW-4), unifying the previously divergent disease signals. Work-order label checks enforce blocking reasons (`src/farmbench/tools/work-order-label-checks.ts:167-183,363-371`). Irrigation settlement is live (see irrigation scenario).

**Broken/missing.** None for this persona. The label gate is enforced on work-order booking via `isBlockingLabelReason`, which is the documented contract.

## Fix

None required.

## Verdict

Blight scouting and label-gated spraying are reachable and drive the cure model.
