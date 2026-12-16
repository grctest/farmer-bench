# Findings and fixes - weather, flies, lameness

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. A footbath-only programme suppresses fly-strike, no-FEC and lameness penalties

- Evidence: `src/farmbench/engine/livestock-husbandry.ts`:
  `programmeActive` (lines 374-382) excludes `footbathRotationId` and
  `lastFootbathOrdinal`; `programmePenalties` gates the no-FEC and fly-strike
  penalties on `programmeActive` (lines 860-910); the unmanaged fallback runs
  only when `programme === undefined` (line 407); and the separate lameness leg
  is `if (programme === undefined && ruminantSpecies(...))` (line 537).
  `dip_footbath` writes `parasiteProgramme.footbathRotationId`
  (`registry-livestock-parasites.ts` lines 219-227).
- Impact: one 1,000-cent footbath makes the herd's programme "present", so it
  skips both the managed penalties (inactive) and the unmanaged penalties
  (branch not taken) and the lameness score - the agent is rewarded for the
  cheapest action. The prompt's caveat records this.
- Fix: treat "programme present" and "programme managed" separately:
  run the unmanaged penalties for any hazard whose specific control record is
  missing (fly control, FEC, footbath interval), and run the lameness leg unless
  a footbath is actually fresh (`footbathOrdinalFor` within
  `FOOTBATH_INTERVAL_DAYS`). Alternatively set `activeProgramme` per hazard
  rather than one boolean.

## Medium

### M1. Hygiene pest state has no consequence

- Evidence: `checkBarnHygiene` writes a seeded `pestCount` and `lastHygieneDay`; no husbandry or welfare reader consumes them (grep shows only the predation seam).
- Fix: feed `pestCount` and hygiene age into the fly-strike band or a mastitis/disease term, so the paid action's benefit is provable.

### M2. Fly control window is not renewed or alerted

- Evidence: the 90-day `FLY_WINDOW_DAYS` freshness cutoff silently expires; no alert names `fly_control`.
- Fix: emit a low-severity notice when control expires inside fly season, with the enabling tool.

## Low

### L1. Shearing relief is binary per year

- Evidence: `shearReliefActive` is a clip-window boolean; fleece regrowth is not modelled.
- Fix: decay relief over months since shearing.

### L2. Lameness and fly thresholds are unpublished

- Evidence: `FLY_SEASON_MIN_TEMP_C` (27), `FLY_WINDOW_DAYS` (90), `FOOTBATH_INTERVAL_DAYS` and `LAMENESS_CULL_SCORE` are engine-internal.
- Fix: publish them in `get_livestock_guide`.

## Checked and working

- Fly season is temperature-driven and the fly-control action stamps a real window.
- Wet months and stale footbaths raise lameness pressure for herds without a programme.
- Shearing is paid, produces wool and reduces fly/heat pressure.
- `checkBarnHygiene` is a priced state mutation; bedding condition reaches mastitis and welfare.
- Condition scores and trends are persisted and observed.
