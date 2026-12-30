# 05 — Mycotoxin and spoilage

## Scope

`mycotoxinRiskIndex`, `wetBinSpoilageBu`; does damp grain spoil and dock?

## Mechanics (source-verified)

- `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` (line 1422) scores a 0–100 mould index
  from `(moisture - 14) * (temperature - 10) * storageHours * profileCoefficient`, with the
  catalog coefficient (corn normalised to 1.0) and a field-DON floor
  (`donAdjustedMycotoxinRisk`). `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` (line 1325) is the
  single sale-grade cap.
- `wetBinSpoilageBu` (line 591) compounds a per-hour rate; the Night market pass calls
  `grainNightShrinkLoss` (`src/farmbench/engine/market-system.ts`) which for any lot with a
  `wetHoldingLimitHours` clock charges `wetBinSpoilageBu(quantity, wetBinNightHours, 0.001,
  prepMultiplier)` plus prep/mixing decay.
- `wetHoldingClockAtHarvest` (line 1759) and `withWetHoldingClockAtHarvest` (line 1795) stamp a
  wet clock at harvest for any lot above the crop's safe storage ceiling; harvest calls it in
  `src/farmbench/engine/crop-completion-harvest.ts` (around line 1689). Corn profile:
  safe ceiling 15%, short-term holding 24–48 h.
- The wet clock advances in the Night pass via `advanceWetHoldingClocks`
  (`src/farmbench/engine/storage-logistics.ts`, line 959; called by
  `src/farmbench/engine/market-system.ts` around line 548), ~9 h per Night in the probe.

## Runtime probe

`probes/probe-spoilage-mycotoxin.seed1.ts` (seed 1, day 250 start, 15 Night passes, 1,000 bu
corn in a bin, 22%/30 °C with a 72 h wet clock vs a 14% control) — output
`probes/probe-spoilage-mycotoxin.seed1.out`.

- **Damp grain really spoils.** The wet lot fell `1000 → 989 → 966 → 935 → 905 → 877 → 849 →
  822 → 795 → 769 → 744 → 720 → 698 → 676 → 655 → 634` bu over 15 nights (36.6% loss). The
  dry 14% control fell only `1000 → 985` bu (1.5%). The wet clock advanced 9 h per night and
  reached 135 h by day 264 (limit 72 h).
- **Mycotoxin index rises.** From 0 at day 250 (0 wet hours) to 100 by day 264; the
  `sampleGradeSuspected` flag flips true and `siloHeatingRisk` becomes true.
- **`nextDaySpoilagePct` readout is misleading.** It returned 3% for both the wet 22% lot and
  the dry 14% lot (both before and after the 15 nights). It is computed unconditionally from
  `wetBinSpoilageBu(lot.quantity, 24, ...)` with no moisture/wet-clock gate.
- **Drying a wet lot fails (blocking).** `manage_storage action=dry` on the lot with two
  explicit wet-clock keys returned `VALIDATION_ERROR` with
  `reason: "INVARIANT_VIOLATION"`, `message: "Canonical JSON does not allow values of type
  undefined"`; the lot stayed at 22% and the wet clock stayed at 30 h. The same dry call on a
  copy **without** a wet clock returned `OK`.

### Root cause (source-verified)

`src/farmbench/engine/drying.ts#clearWetClockIfDry` (line 494) returns

```ts
return { ...lot, wetHoldingHours: undefined, wetHoldingLimitHours: undefined };
```

Those are explicit own properties with value `undefined`; the canonical-JSON state hash in
the dispatcher rejects `undefined` values. Every path that calls it on a wet lot breaks:
`dryGrainLot` (drying.ts line 941), `aerateGrainLot` (drying.ts line 2544), and the automation
aeration helpers (`automation-effects.ts` lines 714, 769). Fix: omit the keys, e.g.
`const { wetHoldingHours: _h, wetHoldingLimitHours: _l, ...rest } = lot; return rest;`.

- **Aeration cannot clear the clock either.** In the 365-day profit probe, daily weather-aware
  aeration got 3 `OK` responses (moisture went 22% → 15.2%) then 109 consecutive
  `VALIDATION_ERROR`s with the same canonical-JSON message. The wet clock remained 3,285 h and
  the lot still collapsed to 21 bu. The `aerate` tool's budget was 8,640c spent with no
  moisture-risk relief.

## Gaps for an AI agent

1. **The core remedy is broken** (critical): drying and aeration both trip over
   `clearWetClockIfDry`'s explicit `undefined`. This is the path the whole prompt asks the
   agent to use.
2. **Wet clock only starts at harvest.** The `wetHoldingClockAtHarvest` stamp is real for
   above-safe-moisture lots, which is good; but a stored lot that becomes wet from condensation
   or a re-wet event has no writer to start one. (Out of the narrow lens, but relevant to a
   "hot humid bin" that never comes from harvest.)
3. **No read-only way to see the next-night spoilage** beyond the over-stated
   `nextDaySpoilagePct`. An agent should be able to see the actual 9-hour Night window and the
   wet-clock limit countdown, which the `get_bin_safety_status` readout provides
   (`wetHoldingHours`, `wetHoldingLimitHours`) but `get_storage_status`'s `nextDaySpoilagePct`
   does not match.

## Verdict for this stage

**Live loss mechanics, blocked recovery.** Damp grain genuinely spoils, heats and crosses the
mycotoxin sample-grade threshold, and the numbers are large (36.6% in 15 nights). But both
recovery paths (`dry` and `aerate` clearing the wet clock) crash on the canonical-JSON
invariant, so an agent cannot stop the loss once a wet lot exists.

