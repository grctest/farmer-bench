# Findings and fixes - seasonal predation

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Realized predation loss is not structured in the observation

- Evidence: `src/farmbench/engine/livestock-tick.ts` lines 879-962 compute
  `predationLossCents` and put it in a notice message only; the herd observation
  carries no structured predation-loss field. The prompt's caveat records the
  attribution gap.
- Impact: an agent cannot sum or compare predation losses by cause from reads, so it cannot tell whether a guard paid off.
- Fix: add a structured `predationLoss` block (headLost, killHead, injuryHead,
  lossCents, cause, year/day) to the herd record and observation, sourced from the same settlement.

## Medium

### M1. Two divergent predation risk projections

- Evidence: `src/farmbench/engine/predation.ts#predationRisk` (engine) and
  `#predationRiskView` / the web plan band are separate projections over the
  same profiles (prompt caveat).
- Fix: make the view delegate to `predationRiskBand(predationRisk(...))` and add a parity test.

### M2. Hygiene pest state has no consequence

- Evidence: `checkBarnHygiene` writes `pestCount`/`lastHygieneDay`; no husbandry, disease or welfare reader consumes them (also found in the fly/lameness audit).
- Fix: feed pest count and hygiene age into the introduction multiplier and fly band.

## Low

### L1. Seasonal band is not surfaced with a peak day

- Evidence: `PREDATOR_PROFILES` peak/spread days are engine-internal.
- Fix: publish `nextPeakDay` and the current band percentage in the herd detail.

### L2. Kill and injury are not distinguished

- Evidence: the profile has separate kill/injury probabilities; persisted loss keeps head only.
- Fix: split the recorded loss into kill and injury head in the movement note.

## Checked and working

- Predator profiles carry seasonal peak/spread bands and seeded risk.
- `fox_raid` applies a real Night take share, and confined housing is safe.
- `predationIntroductionMultiplier` feeds the disease hazard.
- `checkBarnHygiene` and `manage_predation` are priced, state-mutating actions.
- Nightly kill/injury settles through mortality with movement records and a value write-down.
