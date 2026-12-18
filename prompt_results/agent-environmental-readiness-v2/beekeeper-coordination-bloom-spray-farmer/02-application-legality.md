# Stage 2 - Application legality

Evidence: source-verified unless labelled. No runtime probe was run.

## What works

- `pollinatorAllowed(label, {bloomActive, coloniesForaging})`
  (`src/farmbench/engine/application-constraints.ts` lines 446-454) refuses a
  bloom-restricted product applied to a blooming crop while colonies forage. It is
  enforced inside `checkApplicationLabel` (lines 616-621) and the full-scan
  `applicationViolationReasons` (line 1544).
- All four crop-protection labels are `bloomRestricted: true`
  (`CROP_PROTECTION_LABELS`, lines 695-768), so the cut applies to every product.
- Booking and activation both run the gate: `checkZoneSprayBlocks` /
  `checkStandardSprayBlocks` in `src/farmbench/tools/registry-work-orders.ts`
  lines 2205-2252, and again at activation
  (`src/farmbench/tools/registry-work-order-activation.ts` lines 697-728).
- `coloniesForaging` is now state-derived at both live call sites:
  `src/farmbench/tools/work-order-label-checks.ts` lines 152 and 456 use
  `input.state.apiary.length > 0 && stage === 'flowering'`. The caller's
  `coloniesForaging` argument is ignored (previous M3 resolved).
- The zone path and the whole-field path share the same thresholds and reason
  codes, and the refusal is a typed `LABEL_VIOLATION` with per-zone reasons.

## What is broken

- **Strict is the only reachable policy.** `strictLabelPolicy`
  (`work-order-label-checks.ts` lines 311-322) returns true when nothing is
  configured, and no run config, scenario or tool sets `labelPolicy`. `POLLINATOR`
  sits in `STRICT_BLOCKING_LABEL_REASONS` (lines 265-276), so it hard-blocks.
  This contradicts `spray_field`'s description
  (`src/farmbench/tools/registry/field-work.ts` line 375) and
  `lat.md/tool-domains.md` line 45, which both say standard books the pollinator
  hazard as a priced violation. `lat.md/compliance-trade.md` line 39 says the
  single mode is strict - the docs disagree with each other.
- **A pollinator notice cannot unlock the gate.** Neither
  `application-constraints.ts` nor `work-order-label-checks.ts` calls
  `pollinatorNoticeActive`; the notice is only read later by the apiary tick,
  harvest efficacy and the booking result. `POLLINATOR_ADJACENCY`'s advice to
  "relocate hives" (lines 191-218) cannot work either, because the gate counts the
  whole `state.apiary`, not hives near the field.
- **The foraging input is coarse.** `apiary.length > 0 && stage === 'flowering'`
  counts dead colonies (population 0) and ignores hive proximity, active
  pollination contracts and weather. It over-blocks a farm whose hives are far
  from the field and under-blocks nothing (there is no bypass).
- **Observation pre-flight shows allowed.** `src/farmbench/engine/observe.ts`
  lines 386-401 hardcode `bloomActive: false`/`coloniesForaging: false` for the
  published label gate inputs.

## Fix

Decide one authority (see H1 in `findings-and-fixes.md`):

- To make coordination consequential: default `strictLabelPolicy` to `standard`
  as documented, or keep strict but let `pollinatorNoticeActive(state,
  field.id, clock)` clear the `POLLINATOR` cut (add a `pollinatorNotified`
  condition and set it at both call sites and at activation).
- To keep bloom spray prohibited with hives: remove the `'standard'` branch,
  correct the tool description and `lat.md/tool-domains.md`, and stop advertising
  relocation as a remedy.
- Resolve `coloniesForaging` from live, healthy, nearby colonies (population > 0,
  and hive-field geometry once N1 is fixed), not `apiary.length`.

## Verdict

**Enforced but not coordinatible.** The pollinator cut is a real hard gate in the
only reachable mode, and the coordination lever the game advertises cannot change
it.
