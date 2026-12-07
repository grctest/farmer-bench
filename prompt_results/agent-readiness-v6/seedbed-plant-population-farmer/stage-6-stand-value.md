# Stage 6 -- Stand value

`growingCropValueCents` and `computeNav` against persisted population, seed quality,
establishment and stress; queued/proposed orders must not be valued as stands.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | NAV via scoring tools |
| Reachable | pass | scoring reads state |
| Executed | pass | `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts:47`) |
| Effective | not verified | no run to compare NAV to persisted stand |
| Observable/recoverable | pass | `get_field_status` stand readout |
| Settled/durable | pass (source) | `computeNav` (`src/farmbench/engine/scoring.ts`) |
| Repeatable/economical | not verified | no run |

## Trace

- Valuation: `growingCropValueCents(stand, acres)` (`crop-valuation.ts:47`).
- Scoring: `computeLedger`/`computeNav` (`src/farmbench/engine/scoring.ts`).
- Ledger: `postLedgerEntry` (`src/farmbench/engine/ledger.ts`).
- Invariants: `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).
- Source symbol: `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`,
  `src/farmbench/engine/scoring.ts#computeNav`.
- Evidence class: **source-verified** for the wiring.

## Result

The valuation functions are wired and read persisted stands. Whether a thin stand is
correctly discounted, and whether a queued order is excluded from stand value, is **not
verified** without a run. Marked Partial.
