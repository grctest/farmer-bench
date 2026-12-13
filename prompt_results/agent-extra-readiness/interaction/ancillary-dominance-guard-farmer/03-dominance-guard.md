# Stage 3 - Dominance guard: does `ancillaryDominanceGuard` block dominance at a live boundary?

## Design intent

`lat.md/enterprise-economics.md:13`: `ancillaryDominanceGuard` "stops ancillary income from dominating the score".

## What the code does

`ancillaryDominanceGuard` (`src/farmbench/engine/ancillary-income.ts:187-197`) returns true when
`grossCents >= phaseAncillaryCapCents(phase)` or `seasonIncomeCents >= seasonCapCents`.

Live callers: exactly one in `src/` - `src/farmbench/tools/registry/finance.ts:2876`
(plus public barrels `src/farmbench/public/engine.ts:279`,
`src/farmbench/public/engine-misc.ts:5`). In the handler:

```ts
const dominanceBlocked =
  dominanceTripped && (remainingCap === 0 || remainingSeasonCap === 0); // finance.ts:2892-2893
const capped = cappedAncillaryIncomeCents(grossCents, phase);            // :2894
const recordedCents = Math.min(capped.incomeCents, remainingCap, remainingSeasonCap); // :2895-2899
```

The guard's boolean affects only whether the dominance notice is appended
(`:3052`, condition at `:3046-3051`) and two data fields. `recordedCents` would be identical if it were removed: when
`dominanceBlocked` is true, both remaining caps are already 0, so `min(...)` is 0; when it is false, the guard has no effect on the amount.

The guard is not applied on the custom-job-market path at all:
`src/farmbench/engine/custom-job-market.ts` imports only `ancillaryIncomeCents`, `cappedAncillaryIncomeCents` and
`seasonAncillaryRemainingCents` (`:11-17`) - no `ancillaryDominanceGuard`.

## What works

The helper is pure, exported and called by the record path; the notice it gates is a real agent-visible signal.

## What is broken or missing

- **The guard cannot change a decision** (F1, medium): it is a classification used for a notice, while the actual dominance bound is the cap arithmetic.
  Under the prompt's rule ("a metric that cannot change a decision is a finding"), this is advisory.
- **The guard is absent from the second settlement path** (F2, medium): `accept_custom_job` can pay up to the caps without ever tripping the guard or its
  notice.
- The notice is emitted only when `!dominanceBlocked` (`finance.ts:3046-3051`), i.e. never at the moment income is actually blocked - the opposite of what a
  "blocked" signal should communicate. The blocked state is only in the result data.

## How to fix

- Make the guard the single decision point: compute `dominanceBlocked` from it, return a distinct outcome (e.g. `code: 'OK'` with `dominanceBlocked` and no posting, or a
  dedicated informational code) and emit the notice on the blocked transition, not off it.
- Call the same guard in `acceptCustomJob`.
- Document in `lat.md/enterprise-economics.md#Ancillary income` that the hard bound is the phase+season cap and the guard is a classification.

## Runtime status

Not re-probed.
