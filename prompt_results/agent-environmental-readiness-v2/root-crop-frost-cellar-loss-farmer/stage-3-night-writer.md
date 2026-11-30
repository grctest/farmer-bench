# Stage 3 — Night writer

Purpose: check the seam mutates bushels and grade. **Verdict: working**

## Design intent

`lat.md/environmental-systems.md` (storage loss duties). [committed-artifact]

## Source verification

- `agronomy.ts:1587-1595` Night-only caller merges lots and notices.
- `crop-quality.ts:457-472` quantity/value shrink, grade regrade, `storageLossPct` persistence.

## Runtime probe

- 100 cwt / 10,000 cents at -6 C -> 97 cwt / 9,700 cents, loss 0.10->0.13. [runtime-probed]

## What works

The same lot object is written once per night with a deterministic notice id.

## What is broken or missing for an AI agent

No gap at this stage.

## How to fix

None.

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: applyRootFrostExposure (agronomy.ts:1739) books the loss once on Night.
