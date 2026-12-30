# 04 — Drift term and deposition physics

**Question:** do `applySprayTicketDriftTerm` and `driftDepositionFactor` model real
downwind deposition that causes neighbour violations, or is the drift term cosmetic?

## What works

- `driftDepositionFactor` (`src/farmbench/engine/weather.ts:1725`) is a real geometry
  kernel: it returns 0 inside the label setback, 0 for an upwind or crosswind target, and
  decays with distance while scaling with wind. Probe values
  (`probes/probe-drift-term.seed1.out`, buffer 15 m, wind 6 m/s):
  - inside buffer (10 m): 0
  - downwind 100 m: 0.665
  - downwind 500 m: 0.525
  - upwind 100 m: 0
  - crosswind 100 m: 0
  - low wind (1 m/s) downwind 100 m: 0.4275
  - high wind (12 m/s) downwind 100 m: 0.95
- `driftSetbackDistanceM` (`weather.ts:1760`) widens the buffer with wind:
  15 m at 5 m/s → 45 m at 10 m/s → 57 m at 12 m/s.
- `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts:344`) uses the
  same geometry plus `sprayGuardCoverFactor` and a seeded `uniform` roll to charge exposed
  downwind neighbours (`neighbourIsDriftExposed`) via `recordDriftComplaint`. Probe on seed
  1 day 111: `SPRAY_DRIFT_COMPLAINT: "Willow Creek Apiary reported spray drift from F-001"`,
  apiary standing 50 → 45, `complaints: 1`.
- The ticket term is live in production as `sprayTicketDriftMultiplier`
  (`spray-ticket-terms.ts:167`), called at `crop-operations.ts:1269`. A complete ticket with
  confirmed read-back returns 0.5 (`SPRAY_TICKET_COMPLETE_DRIFT_FACTOR`), halving the
  complaint probability.
- The drift risk gate in `spray_field` (`src/farmbench/tools/registry/field-work.ts:365-385`)
  uses the shared `sprayDriftDecision` and refuses with `PRECONDITION_FAILED`,
  `DRIFT_RISK_EXCEEDED` when risk > 0.35; the observation exposes
  `sprayStop.driftBand` and `sprayStop.driftDecision`.

## What is broken or missing for an AI agent

**`applySprayTicketDriftTerm` has zero production callers.** The export at
`spray-ticket-terms.ts:186` is only referenced by its own definition and
`tests/unit/engine/chunk-t10-ticket.test.ts`; production code calls
`sprayTicketDriftMultiplier` directly and does the probability multiplication in
`crop-interventions.ts#applySprayDriftComplaints`. The prompt's promised
"applySprayTicketDriftTerm settles" path is therefore tests-only.

**The documented 0.75 "specified" tier is unreachable from ticket fields alone.** With a
complete-but-no-readback ticket and no `instructionText`, probe output gives
`multiplier: 1.5` (the vague-chore multiplier) rather than 0.75
(`probes/probe-drift-term.seed1.out`, `specifiedNoReadBack`). It only returns 0.75 when the
separate `instructionText` also grades `specific` (`specifiedWithInstruction` in the same
probe output). The advertised "complete ticket without read-back keeps three quarters"
therefore silently behaves as a vague-ticket penalty unless an agent writes good
instruction prose too. Conversely, the fallback `return 1` after the `vague` check in
`sprayTicketDriftMultiplier` is unreachable because `scoreTaskInstruction` always returns
`specific` or `vague`.

**Drift risk gate ignores zoned crop stands.** `spray_field`'s gate computes
`driftComplaintRisk(..., state.fields.find(f => f.id === fieldId)?.cropStand?.cropId)`
(`field-work.ts:374-385`). On spatial fields the stand lives in `field.zones[].cropStand`
(the probe field F-001 had `field.cropStand === undefined` and zones `Z-01/Z-02` in
`emergence`), so the gate evaluates with an undefined crop id. On seed 1 day 118 that
changes the risk from 0.06 (corn_early) to 0.385 (undefined) — a different gate result.

**`applicationConditionsFromGeometry` remains uncalled.** `src/farmbench/engine/application-constraints.ts:84`
has zero references in `src/` beyond its declaration (and no test import). It was listed in
the prompt's remediation inventory; wire it into the label checker or drop it.

## Fix

- Call `applySprayTicketDriftTerm` in `crop-interventions.ts#applySprayDriftComplaints` (or
  have `sprayTicketDriftMultiplier` delegate to it) so the published term and production
  path are one authority, and add a parity test.
- Fix `sprayTicketDriftMultiplier`: return `SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR` when the
  ticket has any precision fields without read-back (regardless of instruction text), and
  reserve `VAGUE_HOURS_MULTIPLIER` for truly blank tickets; remove the unreachable
  `return 1` or document it.
- Resolve the crop id from zone stands in `spray_field` drift gating
  (`field.cropStand?.cropId ?? field.zones?.find(z => z.cropStand)?.cropStand?.cropId`).
- Wire `applicationConditionsFromGeometry` into the spray label check or delete it.

## Evidence

- `probes/probe-drift-term.seed1.ts` / `.out` (`runtime-probed`).
- `source-verified`: `weather.ts:1725-1780`, `crop-interventions.ts:235-420`,
  `spray-ticket-terms.ts:167-215`, `field-work.ts:365-385`, `application-constraints.ts:84-100`.
