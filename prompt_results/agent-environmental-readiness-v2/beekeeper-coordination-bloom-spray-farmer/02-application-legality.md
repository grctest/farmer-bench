# Stage 2 - Application legality: does `pollinatorAllowed` block a bloom spray?

Verdict: **PARTIAL** - the gate exists and blocks, but on a coarse proxy.

## Evidence

- `pollinatorAllowed` (`application-constraints.ts` 447-457) refuses only when
  the product label is `bloomRestricted` **and** `bloomActive === true` **and**
  `coloniesForaging === true`. `checkApplicationLabel` turns that into a
  `POLLINATOR` refusal (618-624); the full-scan reasons include it (1550).
- Bloom-restricted labels are engine-owned (`application-constraints.ts`
  675-758, 838); insecticides carry the flag.
- The conditions come from `work-order-label-checks.ts` 174-175 and 485-486:
  `bloomActive: stage === 'flowering'` and
  `coloniesForaging: input.state.apiary.length > 0 && stage === 'flowering'`.
- `windTowardSensitive` in the same conditions block is derived from the
  nearest neighbour bearing versus wind direction (150-162), so that part is
  state-derived.

## What is broken for an agent

`coloniesForaging` is true whenever **any** apiary colony exists, even if no
hive is seamed to the field, all colonies are dead, or the hives are kilometres
away; and it is false if the agent has no apiary even when a neighbour's hives
are adjacent. `bloomActive` is the crop stage, not the bloom calendar or actual
flowering. The gate therefore over-blocks the agent's own distant hives and
ignores actual adjacency. See F36-01.

The notice is not consulted: `pollinatorNoticeActive` is absent from
`checkApplicationLabel`, so a coordinated spray is still refused (or not)
identically. Coordination changes consequences, not legality.

## Fix

- Derive `coloniesForaging` from live, field-linked colonies
  (`effectiveHives`/`apiarySeams` for the field) and `bloomActive` from the
  stand's stage (or shared bloom helper), and include neighbour apiaries at
  drift distance (F36-01).
