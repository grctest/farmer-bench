# Stage 8 — Evidence and settlement

## Contract

Threshold-driven treatment must change yield and cash, not only a notice.

## Implementation and live-caller chain

`wildlifeFieldFactor` (`engine/wildlife.ts:430-462`) multiplies field yield by remaining damage after controls; both the install tool and `scout_wildlife` post ledger entries. Status surfaces the economics only for installed controls (`:172-195`).

## Evidence

- **source-verified:** damage and settlement chains.
- **runtime-probed:** cash/control mutation on install; no pre-install recommendation observed ([H2](findings-and-fixes.md)).

## Verdict

**Partial.** Settlement is real; agent-facing guidance before spending is missing.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
