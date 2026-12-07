# Stage 1 — Orientation

Question: does `buildObservation` show stored days, current grade and expected degradation
before the agent decides?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Observation entry | `observe-views.ts#buildSalesObservationSlices` (line ~780-871) | Inventory sales slice is built per lot with `grade`, `moisturePct`, `mycotoxinRiskIndex`, `wetHoldingHours`, `spotQuoteCentsPerUnit` and `enablingTool: 'sell_spot'`. | source-verified |
| Quality outlook | `cropQualitySaleOverlay` (`crop-quality.ts:2400`) | Attached only when it has potato cellar rot, sugar-beet storability or barley germination-decay fields (`observe-views.ts:825-833, 869`). | source-verified |
| Stored days | elapsed days computed inside the overlay (`crop-quality.ts:2410-2416`) | Computed but not returned as a field; only derivative outlooks are returned. | source-verified |
| Expected degradation for ordinary grain | none | No field projects the `grainGradeAfterStorageDays` ladder for corn/soy/wheat in the sales slice. | source-verified |

## Trace

`buildObservation` reaches the sales slice through `buildSalesObservationSlices`. The slice is
rich for price and moisture risk (grade, mycotoxin, wet-holding hours, authoritative spot quote)
and names the enabling tool. It is thin for storability: the only degradation disclosure is the
`cropQualityOutlook` block, and that block is populated for potato, sugar beet and barley
germination only. A corn or soybean lot held in a bin shows its grade and moisture but not how
many days it has been stored or what grade it is expected to settle at.

## Verdict: Partial

The agent can see the current grade and the quote, but cannot see stored days or the projected
grade for the ordinary grain case that the nightly aging ladder governs. See finding F17-3.
