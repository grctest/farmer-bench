# Stage 1 — Orientation

List every artifact field that must be recomputed: finalHash, outcome, NAV, profit, harvested-lot counts.

## What works

`lat.md/validity-evidence.md:11` documents the committed baseline and the fields checked. `scripts/check-reference-year.ts:74-95` compares `finalHash`, `profitable`, `outcome` and four numeric fields (`openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots`). `scripts/reference-year-common.ts:22-59` defines the recomputed attempt shape with exactly those fields.

## What is broken or missing for an AI agent

The reference check is a script, not a public tool; an agent inside a season cannot see reference-year drift or pin it in an observation.

## How to fix it

Expose the drift verdict as a `referenceYear` section in the automated validity evidence and a read-only operator tool.

## Evidence

[source-verified] `check-reference-year.ts:74-95`; `reference-year-common.ts:21-59`; `lat.md/validity-evidence.md:7-11`.
