# Findings and fixes: postharvest lines

Evidence: source-verified. No runtime probe.

## F-01 (Medium) Value premium is booked to income at processing, before any sale

- Where: `src/farmbench/engine/postharvest.ts:617-697` (`premiumCents` posted as `inventory` debit / `other_income` credit).
- Why it matters: a line raises NAV and income immediately on processing, so a premium lot that later spoils still booked the income; the 0.6 spoilage write-down only reverses 60% of the raised value.
- Fix: capitalise the premium into the graded lot's book value only (no `other_income` leg), and recognise income at sale.
- Positive regression: NAV rises by the premium but income stays zero until the lot sells.
- Negative regression: a spoiled lot reverses the full premium.

## F-02 (Low) `PRECONDITION_FAILED` is a catch-all

- Where: `postharvest.ts:536-547`.
- Fix: use a specific `CROP_SHARE_RESERVED` code.
- Positive regression: the reserved-lot refusal names crop share.
- Negative regression: another precondition keeps its own code.

## F-03 (Low) Ambiguous `UNKNOWN_ID`

- Where: `postharvest.ts:506-515`.
- Fix: split into `UNKNOWN_LINE`/`UNKNOWN_LOT`.
- Positive regression: a bad lot id names the lot.
- Negative regression: a bad line id names the line.

## F-04 (Low) Two seven-day constants with different meanings

- Where: `POSTHARVEST_PROCESSING_WINDOW_DAYS` (`:184`) and `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (`:199`).
- Fix: name them explicitly in the readout so an agent can tell the daily-cap window from the graded lot's life.
- Positive regression: the status readout publishes both with labels.
- Negative regression: changing one does not silently change the other's meaning.
