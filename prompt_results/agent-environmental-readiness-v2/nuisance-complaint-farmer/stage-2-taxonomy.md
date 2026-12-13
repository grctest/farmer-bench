# Stage 2 - Taxonomy: are odour, runoff, noise and trespass represented?

## What works (source-verified)

- `COMMUNITY_COMPLAINT_KINDS` publishes six kinds: `drift`, `odour`, `runoff`, `noise`,
  `trespass`, `crop_damage` (`src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS`).
- Every kind has a catalog event id mapping (`complaintEventId`) and a magnitude band in
  `EVENT_MAGNITUDES` (drift/odour 0.25-0.75, runoff 0.35-0.85, noise 0.2-0.65, trespass
  0.25-0.75, crop damage 0.3-0.9), so the standing debit (`complaintStandingDelta`) is scaled per
  kind.
- Catalog complaint events exist with non-zero probabilities: drift 0.05, odour 0.04, runoff 0.03,
  noise 0.03, trespass 0.04 (`src/farmbench/catalog/data/events/events.json`).
- Causal signals cover odour (spills/manure violations), runoff (eroding fields/runoff
  violations), noise (night harvest/till/mow orders) and trespass (open animal escape), plus
  wildlife and security night complaint paths
  (`src/farmbench/engine/community.ts` `causalComplaintSignals`,
  `applyWildlifeNightComplaints`, `applySecurityNightComplaints`).

## What is broken or missing

- `crop_damage` has no catalog event row; the kind is reachable only through the wildlife night
  path (and an agent-filed complaint), so its event band is used only for magnitude scaling.
- The causal signals are night-only and recomputed from a coarse state view (counts of spills,
  violations and orders), not from per-field nuisance magnitudes.
- Odour and runoff signals are derived from manure/waste/erosion state, which is a good causal
  basis, but there is no noise measurement (only the presence of a night operation).

## How to fix

1. Add a catalog `crop_damage` complaint event or document that wildlife is its only source.
2. Derive signal magnitude from the underlying severity (spill volume, eroded kg/ha, machine
   noise hours) rather than a count.
3. Keep one band authority: `EVENT_MAGNITUDES` for both event and causal complaints.
