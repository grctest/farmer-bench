# Findings and fixes — herd-work-day farmer (v3)

Severity-ranked findings from this re-analysis. All findings were re-derived from current
source and seed-1 dispatcher probes; no line number was trusted from v1/v2 folders. This
is a NEW scenario (prompt 54), so there is no v1/v2 status column — statuses below mean:
**NEW** found this pass, **FIXED** post-v2 fix verified closed now, **still-open** carried
from current remediation context and unresolved.

## Critical

None. No routine muster action crashed the run; the dispatcher advanced five days of
night passes cleanly, and the full published 365-day reference completes (unprofitably).

## High

### HW-1 — FEC direction and product rotation are inert (NEW)

`src/farmbench/engine/herd-work.ts:246-252` calls `drenchEfficacy` with
`lastDrenchProduct: product`, so `rotated` is always false in
`src/farmbench/engine/livestock-husbandry.ts:542-544`. The `targeted && rotated` branch
(`:549-555`, efficacy 0.95) is unreachable and `fecEpg`/`daysSinceFec` never change the
result; all drenches take the 0.6-efficacy `!rotated` branch (`:556-564`). No disease or
parasite state is cleared anywhere in `runDrenchDecision` (`:229-301`). Probe: fresh-FEC
wormer and stale-FEC ivermectin returned identical result data.

**Fix:** derive FEC and last product from `herd.parasiteProgramme` (as in
`src/farmbench/tools/livestock/registry-livestock-parasites.ts:117-133`), pass the real
`lastDrenchProduct`, apply `outcome.efficacy` to a stored parasite/disease load, and make
later disease progression read it.

### HW-2 — Resistance accumulator always rises and has no consumer (NEW)

`src/farmbench/engine/herd-work.ts:260-265` adds >=0.05 per drench because efficacy is
forced below 0.8 (HW-1). Correct, rotated, FEC-targeted drench is punished identically to
a blind repeat. The value is read only to compute itself and shown only by
`manage_herd_work status` (`src/farmbench/tools/registry/herd-work.ts:111-125`). Probe:
0 → 0.05 → 0.10.

**Fix:** use `outcome.resistanceRisk` (not efficacy<0.8) for the increment, let a rotated
targeted drench hold or reduce it, and feed the accumulator into subsequent efficacy and
treatment cost.

## Medium

### HW-3 — Booking has no timing or per-day capacity (NEW)

`src/farmbench/engine/herd-work.ts:90-158` bounds only day 1..365, cash and the 24-session
cap; completion paths (`:161-172`, `:205-215`, `:229-244`) never check the scheduled day.
Probe: five day-3 sessions were booked and completed on day 1 with no hour/crew check,
despite 2-4 h profiles in `HERD_WORK_KINDS` (`:18-22`).

**Fix:** gate completion on `clock` >= scheduled day/year; budget `HERD_WORK_KINDS[kind].hours`
against `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`; reject or queue when full.

### HW-4 — Drench result omits efficacy and rotation feedback (NEW)

`src/farmbench/engine/herd-work.ts:294-299` drops `outcome.efficacy`, `resistanceRisk`
and `note`.

**Fix:** add those fields plus `product` and `nextResistance` to the returned `data`.

### HW-5 — FEC inputs are caller-supplied, not herd-derived (NEW)

`src/farmbench/tools/registry/herd-work.ts:92-93` defaults `fecEpg=0`, `daysSinceFec=99`;
`runDrenchDecision` never reads `herd.parasiteProgramme` written by the FEC diagnostic
(`src/farmbench/tools/livestock/registry-livestock-parasites.ts:58-94`).

**Fix:** read `parasiteProgramme` by default; allow labelled caller overrides only.

### HW-6 — Duplicate treatment ids for same-tick drenches (NEW)

`src/farmbench/engine/livestock-health.ts:52` builds `TRT-<groupId>-<tick>`. Probe: two
drenches in one phase both produced `TRT-H-001-1`.

**Fix:** include the session id or a per-herd sequence in the id; validate uniqueness.

### HW-7 — Orientation gap: weight/condition/FEC/fridge absent from core views (NEW)

`HerdObservation` includes `avgWeightKg` only when already set and no condition/FEC/fridge
(`src/farmbench/engine/observe.ts:189-206`, `:684-724`); `get_herd_status` omits weight,
FEC and treatments (`src/farmbench/tools/registry/foundation.ts:156-229`). Probe: opening
herd showed no weight before a weigh.

**Fix:** add baseline-estimated weight (with `estimated` flag), condition score, BCS
summary, FEC age/value, withdrawal ticks and fridge summary to both views.

### HW-9 — No profitability floor; muster sessions are net costs (still-open)

Seed 1 ends -5,634,594 cents (`docs/reference/scripted-year-baseline.json`); this is the
known cross-persona open item in `lat.md/agent-readiness.md#Post-v2 remediation pass
(current implemented state)`. Symmetric weigh noise, no drench health payoff and booking
fees mean a mustered year cannot out-earn blind management.

**Fix:** external fixed-cost/yield calibration plus a profitability floor, and price the
health payoff once HW-1/HW-2 are fixed. Not locally implementable with arbitrary constants.

## Low

### HW-8 — No species/product validation on mustered drench (NEW)

Any product string is accepted for any species (`src/farmbench/engine/herd-work.ts:89-110`,
`:229-301`); probe drenched a layer herd. Existing rules at
`src/farmbench/engine/livestock-husbandry.ts:574-584` are unused here.

**Fix:** validate product against species via `TreatmentProductRule` before recording.

### HW-12 — Fridge seam only exists after booking (NEW)

`advanceHerdWorkNight` no-ops while the seam is undefined
(`src/farmbench/engine/herd-work.ts:333`), first created by booking (`:82-87`, `:143-155`).
A never-mustered farm reports a perfect fridge forever.

**Fix:** create the seam on livestock registration or lazily in `advanceHerdWorkNight`.

### HW-13 — `vaccineEfficacy` floor 0.5 (NEW)

`src/farmbench/engine/herd-work.ts:339-342` never lets a warm fridge fully invalidate a
vaccine. Advisory: lower the floor if total loss is intended, and pass the run seed into
the vaccination roll at `src/farmbench/tools/registry/animal-care.ts:259-265`.

### HW-14 — BCS trend needs a separate tool (NEW)

Weigh does not seed `conditionScoreHistory`; only `track_condition` does
(`src/farmbench/tools/registry/animal-care.ts:527-577`), with Night append at
`src/farmbench/engine/livestock-tick.ts:947-954`. Use `nextBcsHistory`
(`src/farmbench/engine/livestock-depth.ts:137-155`) from the weigh session.

### HW-15 — `hoof_trim` vs `trim` discoverability (NEW)

The published kind is `hoof_trim` (`src/farmbench/engine/herd-work.ts:18-22`) while tool
text says "trim" (`src/farmbench/tools/registry/herd-work.ts:33-34`). Accept `trim` as an
alias or fix the description.

## Verified FIXED (post-v2, re-derived this pass)

- **HW-10 — Weigh cannot invent performance.** `src/farmbench/engine/herd-work.ts:190-195`
  defaults to `DEFAULT_CULL_WEIGHT_KG` (`src/farmbench/engine/livestock-breeding.ts:104-112`)
  with bounded 0.97..1.03 noise. Probe: undefined → 2 kg for a layer.
- **HW-11 — Cold chain is real and gating.** Fridge warms only without power
  (`src/farmbench/engine/herd-work.ts:304-336`), runs on owner-only and crewed Night
  passes (`src/farmbench/engine/labor-system.ts:553`, `:595`, `:927`), lowers
  `vaccineEfficacy` (`:339-342`) and flips `husbandry_task vaccinate` to ineffective
  (`src/farmbench/tools/registry/animal-care.ts:256-282`). Probe: 4 → 20 C, efficacy
  1 → 0.6, `vaccineEffective: false` at 0.9. Tool is state-gated
  (`src/farmbench/tools/registry.ts:458-489`) and its fallback schema carries all
  arguments (`src/farmbench/tools/input-schema-fallbacks.ts:148-155`).
- **Trim completion and ledger.** `runHoofTrimSession` stamps foot care
  (`src/farmbench/engine/herd-work.ts:220`); probe found a `foot_trim` ledger entry.
- **Alerts wired.** `herdWorkAlerts` reaches `buildObservation`
  (`src/farmbench/engine/observe.ts:939`); probe saw `herdwork:fridge` and a due-session alert.
