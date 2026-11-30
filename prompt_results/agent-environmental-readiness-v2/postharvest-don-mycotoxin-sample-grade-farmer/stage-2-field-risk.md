# Stage 2 — Field risk

Purpose: check the growing-season decision carries into storage. **Verdict: working**

## Design intent

`lat.md/precision-agronomy.md#Pest pressure`. [committed-artifact]

## Source verification

- `crop-completion-harvest.ts:879` `donRiskPct = Math.round(diseasePressure * 100)`; `:1099` stamps the lot.
- `crop-quality.ts:1546-1557` `donAdjustedMycotoxinRisk` takes max(base, fieldRisk).

## Runtime probe

- A 60% field risk forces index >=60 even in a cool dry bin. [runtime-probed]

## What works

A clean bin cannot hide field risk and a clean field cannot inflate storage risk.

## What is broken or missing for an AI agent

No gap at this stage.

## How to fix

None.

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: head-blight timing adjustment persists onto the harvested lot via donAdjustedMycotoxinRisk (:1591).
