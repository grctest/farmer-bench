# Findings and fixes — sunflower

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — Unharvested sunflower writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); consumers `#unharvestedHistoryMarkers:720`, `#unharvestedCarryoverFitnessFactor:745`; rollover reader `src/farmbench/engine/scheduler/carry-over.ts`.
- Before/after: before, sunflower planting row with no yield; after rollover, markers `[]` and successor fitness `1` (expected `<1` for a dry-bean host-group successor).
- Exact fix: add `sunflower` to the marker table (or document the narrower intent).
- Negative regression: plant sunflower, never harvest, roll over, plant dry bean/sunflower → fitness `<1`.
- Positive regression: harvest, roll over → fitness `1`.

## F2 (Medium) — Pollination boost is `fs25_boosted` but has no dedicated shortfall alert

- Where: `sunflower.json#pollination_effect: fs25_boosted`; `pollinationSensitivity` (`src/farmbench/engine/bees.ts`), `beeHazardYieldFactor` (`src/farmbench/engine/crop-quality.ts`).
- Consequence: `pollinationPct` is visible in field status, but no alert names `manage_bees` when the boost is missing at flowering.
- Exact fix: emit an actionable pollination alert during flowering when hive coverage is below the boosted target.
- Negative regression: no hives at flowering → alert present with `manage_bees` enabling tool and lower realized pounds.
- Positive regression: hives present → no alert and higher `pollinationPct`.

## F3 (Low) — Contract-discounted settlement

- Where: `CONTRACT_DISCOUNTED_CROPS` includes `sunflower` (`src/farmbench/engine/timing-curves.ts:1059`); 0.8 fallback (1111).
- Status: intentional; ensure no surface presents the oil contract as price-neutral. No code fix found.
