# Stage 2 - Application legality

## What works (source-verified)

- `pollinatorAllowed(label, {bloomActive, coloniesForaging})` returns false only for a bloom-restricted product applied to a blooming crop while colonies forage; it is used inside `checkApplicationLabel` (line 616) and the zone check (line 1544).
- The label reason maps to `spray_pollinator` / `bloom_spray:pollinator_hazard` (`work-order-label-checks.ts` lines 30/50); under the default policy the hazard is a priced violation plus warning while still booking, and strict mode hard-blocks (`LABEL_VIOLATION`).
- The spray tool description states the mode explicitly, and the booking requires valid certifications.
- `driftOffTarget` is enforced as a reason under the label gate.

## Gaps for an agent

- `coloniesForaging` is supplied by the caller/engine as a boolean; the label gate does not itself locate hives, so a spray beside hives can pass when the caller says no colonies are foraging (Medium - the gate trusts an input that the apiary knows better).
- Under the default (non-strict) policy the pollinator hazard does not block the booking; the agent must know that a violation is charged.

## Fix

Resolve `coloniesForaging` from live apiary state inside `checkApplicationLabel`'s call site (as the harvest path already does) rather than accepting it as an argument.

## Verdict

**Reachable and functional**, with a trust gap on the foraging input.
