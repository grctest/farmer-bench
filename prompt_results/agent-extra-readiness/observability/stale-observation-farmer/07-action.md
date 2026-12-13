# Stage 7 - Action

Can the agent refresh or apply a fresh reading through a real tool and settle it?

## Contract

The action must be a real state mutation, not a no-op or notice-only result,
and must not publish hidden field truth.

## What the source shows (verified)

- **Refresh** - `order_imagery` (`src/farmbench/tools/registry/imagery.ts:26-52`)
  calls `orderImagery`, which posts a real ledger debit and appends the order
  (`src/farmbench/engine/imagery.ts:210-242`). Only noisy estimates and
  confidence are stored - the truth values used to draw them are local and
  never returned (`:166-192`).
- **Apply** - `apply_imagery_prescription` (`registry/imagery.ts:57-70`) calls
  `applyImageryPrescription`, which validates freshness and zones, posts a
  45,000-cent fee, and writes per-zone `variableIrrigation` through
  `setVariableIrrigation` (`imagery.ts:264-346`). Those factors are consumed by
  real irrigation delivery (`src/farmbench/engine/water-rights.ts:1848` via
  `variableIrrigationFactor`), so the effect settles.
- **Read** - `get_imagery_status` reports orders, derived advice, freshness and
  alerts (`registry/imagery.ts:75-103`).

## Defects

- **SO-01 (Medium)** - refresh dies permanently once 12 orders have accumulated
  (no eviction; see [findings-and-fixes.md](findings-and-fixes.md#so-01)).
- **SO-04 (Low)** - the prescription writes the same field-level factor to every
  zone and records no "applied" marker, so re-applying the same order charges
  45,000 cents again.

## Verdict

**Both actions are real and settle**, subject to the lifetime order cap and the
missing applied marker.
