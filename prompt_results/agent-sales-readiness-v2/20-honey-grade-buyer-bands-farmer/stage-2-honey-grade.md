# Stage 2 — Honey grade

Check: Trace `honeyGrade`; does the grade mutate onto a sellable lot and change price?

## What works

`honeyGrade` (`src/farmbench/engine/apiary-quality.ts:123-...`) assigns A/B/C/processing from moisture, purity, crystallization, residue and smoke; multipliers 1/0.9/0.72/0.4 are published in [[lat.md/enterprise-economics#Apiary quality]]. It is called at `registry-apiary-harvest.ts:226`, `apiary-quality.ts:319`, and via `honeyGradeFromHiveState` in observation (`observe-views.ts:988`). The harvest tool stamps `gradeMultiplier(lotGrade)` on the lot (`registry-apiary-harvest.ts:247-250`) and the sale folds `gradeMultiplier` in (`registry-livestock-sales.ts:514-529`). [[lat.md/livestock#Apiary]]

## What is broken or missing for an AI agent

Honey grade lives on colonies/derived lots rather than a single canonical honey lot at every stage; the sale recomputes a minimum multiplier across apiary entries (`:192-209`).

## How to fix

Publish the effective payable honey multiplier pre-sale in the credentials slice.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
