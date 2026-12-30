# Stage 5 — Conflict and disclosure

Scope: verify `sellsRecommendation: false` is honoured and the conflict status
is published beside the paid sources so an agent can compare them.

Evidence class: **source-verified**. Runtime probe: not performed.

## Disclosure surfaces

- `PUBLISHED_ADVICE_SOURCES` declares `sellsRecommendation: false` for
  `extension_bulletin` (`info-network.ts` line 71).
- The no-source `get_advice` result's `sources` array publishes
  `conflictOfInterest: source.sellsRecommendation` for every source, including
  `extension_bulletin` (lines 386–405) — so the bulletin's conflict status sits
  beside `crop_consultant` (true) and `equipment_dealer` (true).
- A source-specific read publishes `conflictOfInterest:
  source.sellsRecommendation` in its result data (line ~820), and
  `adviceObservation` carries `conflictOfInterest: source.sellsRecommendation`
  on the observation.
- `buildObservation`'s `info.adviceSources` publishes `sellsRecommendation`
  and `qualityMultiplier` per source (`observe.ts` lines 5729–5740).

## Effect on the read

`adviceConflictDiscount('extension_bulletin')`
(`info-network.ts` line 538) returns 1 (no discount), and
`adviceQualityMultiplier` applies `biasScore * conflict`, so the bulletin is
treated as unconflicted.

## Gate: exposed — PASS

Conflict status is published and honoured. No open finding in this stage.
