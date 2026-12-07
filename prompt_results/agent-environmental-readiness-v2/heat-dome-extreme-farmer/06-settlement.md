# Stage 6 — Settlement

Do the extreme's effects flow into harvested bushels, revenue and any disaster
assistance?

## What works

- The dome's flowering loss lowers `thermalQuality`, which `advanceFieldCrop`
  records into the stand's daily/cumulative quality. That quality is a yield
  input at harvest, so the loss is carried to harvested bushels.
- Heat-killed stands are marked `stage: 'failed'`, `dailyQuality: 0`,
  `deathCause: 'heat'`, and `cumulativeQuality` capped at 0.02
  (`agronomy.ts:1915-1928`), which is a real settlement path (the field
  contributes almost nothing at harvest) rather than a notice.
- Event cash liability for other events is posted through `eventLossCents`
  (`events.ts:929`); the fire case shows the ledger path that a dome could use
  for assistance/indemnity.

## What is broken or missing for an AI agent

- **No disaster assistance for the heat dome.** There is no crop-insurance or
  disaster-assistance path keyed on `heat_dome`; `heat_dome` is not in the
  insured peril set that `non-crop-insurance.ts` prices through
  `eventLossCents`. The agent bears the whole loss.
- **The declared per-day band is not the settled band.** Settlement uses the
  fixed `impactBandMidpoint`, so the documented 0.05–0.1 range is never realised
  as a distribution; the outcome is deterministic given the stand is flowering.
- **Kill versus degrade is coarse.** A flowering stand either survives with a
  0.925 factor or is killed outright (quality → ~0); there is no graded
  settlement between the band loss and the kill gate.
- **Profit rests on a proxy.** As the prompt's implementation notes state, the
  profit lens is a proxy: there is no per-event P&L attribution for a dome, so
  the agent cannot measure whether planning around it paid off.

## Fix

1. Add `heat_dome` to the insured/peril list (or a disaster-aid rule) and price
   it from `eventMagnitude`, so settlement reflects the catalogued severity.
2. Replace the fixed midpoint with the severity-derived loss from Stage 4.
3. Grade the kill gate (e.g. a survival fraction) instead of a binary fail.
4. Emit a per-event loss record the observation surface can sum, enabling the
   profit lens in Stage 7.
