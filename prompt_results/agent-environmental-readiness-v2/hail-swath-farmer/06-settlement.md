# Stage 6 — Settlement

Do field-specific hail losses flow into harvested bushels, revenue and claims?

## What works

- `hailQualityFactor` enters `physicalQuality` (`agronomy.ts:1766`), which is a
  settled input to `advanceFieldCrop`; lower quality means lower realised
  yield at harvest, so hail reaches bushels and revenue.
- Hail-killed stands are marked `failed` (`agronomy.ts:1915-1928`), which the
  harvest and replant paths treat as near-zero value.
- Event financial losses for asset damage use `eventLossCents` with the
  event's compound factor (`events.ts:929`), so severe overlapping events
  price higher.

## What is broken or missing for an AI agent

- **Loss is not field-specific at settlement.** Because out-of-swath fields
  keep 0.3 of regional intensity, the harvested-bushel difference between a
  hit and a miss field is muted; "field location changes the bottom line" is
  only weakly true.
- **No hail claim/indemnity settlement.** `heat_dome`/`hail` are not in an
  insured peril path that pays out; the agent cannot recover losses the way the
  persona implies ("file insurance").
  [Enhancement-pass correction: a hail-keyed prevented-planting indemnity does
  settle (`insurance-engine.ts:92-100,438-538`) and crop-loss claims settle from
  policy terms (`:799-894`). What is absent is a claim keyed to the swath's
  per-field loss - see corrected HS-07.]
- **Kill is coarse.** A field is either fine or `failed`; there is no graded
  stand reduction settling partial hail loss for mature crops.
- **Profit is a proxy.** There is no per-event P&L attribution for hail, so the
  agent cannot read whether a scouting/replant decision paid.

## Fix

1. Remove the background floor so per-field losses actually differ at harvest.
2. Add a hail indemnity path priced from the per-field realised loss.
3. Grade stand loss rather than a binary fail.
4. Emit a per-event loss record that the observation surface can sum.
