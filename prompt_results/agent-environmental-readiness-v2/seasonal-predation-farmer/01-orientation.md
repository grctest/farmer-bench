# Stage 1 - Orientation

Calendar day and season, predator band, herd exposure and housing/hygiene status:
can the agent see the seasonal risk before it acts?

## What works (source-verified)

- The four-phase clock and the 365-day calendar are the run's time authority
  (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`,
  `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`); every read carries
  `day`, `yearIndex` and `phase`.
- A registered herd's observation carries the engine risk band, the measured
  avoided-risk percentage, recovery step codes, days to the selected predator's
  peak and the lifetime event count
  (`src/farmbench/engine/observe-views.ts#projectHerdBlocks` at ~4288-4298;
  `src/farmbench/engine/observe.ts#HerdObservation` at ~1442-1446).
- `manage_predation action=risk` returns the full engine view: nightly risk
  percent, band, selected predator, peak day, control efficacy, guardian
  efficacy, protection before/after, uncollected carcasses, pasture read and
  recovery path (`src/farmbench/engine/predation.ts#predationRiskView`,
  `src/farmbench/tools/registry/predation.ts` at ~122-128).
- `manage_predation action=status` returns the per-herd event/control/hygiene
  record and the predation alerts
  (`src/farmbench/tools/registry/predation.ts` at ~140-164).
- Fox raid and wildlife events are in the event list, and the housing guide is
  readable through `get_herd_guide`
  (`src/farmbench/tools/registry/housing.ts` at ~1080-1082).

## What is broken or missing for an AI agent

- **Two bands with one name.** The observation's `predationRiskBand` comes from
  the engine probability, while `get_herd_status` computes the same field from
  lifetime event count (0 low, 1-2 medium, >=3 high)
  (`src/farmbench/tools/registry/foundation.ts` at ~688-693). An agent that
  orients with `get_herd_status` gets a different answer from the prompt
  observation. (Medium, `PF-4`.)
- **The risk view is not the night's risk.** `predationRisk` keys its draw to
  `clock.phase`, and the view is read in whichever interactive phase the agent
  happens to be in, while settlement runs on the Night pass
  (`src/farmbench/engine/predation.ts` at ~385-399, ~669, ~913). Worse, the Night
  pass itself reads the post-advance morning clock. (Medium, `PF-5`.)
- **Peak projection runs backwards after the peak.** `daysToPeak` is plain
  `peakDay - clock.day`, so it goes negative for the rest of the year with no
  wrap to the next annual peak, and only the single worst predator's peak is
  shown (`src/farmbench/engine/predation.ts` at ~677-678). (Low, `PF-13`.)
- **Realized loss is invisible in orientation.** The herd record has a band and
  a protection percentage but no structured loss, kill/injury split or cause
  (see stage 6). (Medium, `PF-3`.)
- **The guardian mitigation is not discoverable.** The orientation text never
  says that a guardian dog must itself be registered for predation and watered
  within two days before `assign_guardian` can succeed (stage 4, `PF-1`).

## Verdict

**Exposed but conflicting.** Raw state is readable, yet two agent-facing
surfaces publish different predation bands and the pre-night view is not keyed
to the Night settlement draw.
