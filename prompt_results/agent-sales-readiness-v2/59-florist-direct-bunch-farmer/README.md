# 59 - The florist-direct-bunch farmer

Audit of one narrow sales lens on FarmBench: a standing-priced florist direct channel
(`florist_direct`) buys daily bunch capacity only at accepted grades, deducts bunching
labour, and rejects a caller-supplied price. The question is whether that loop works
end-to-end through the public tool surface, not whether the whole farming life works.

Evidence labels used in this folder: **source-verified** (file/symbol chain read),
**runtime-probed** (a fixed-seed `bun` probe against the real engine + dispatcher was
executed and its output is quoted), **committed-artifact** (a checked-in artifact is
cited instead of re-running it). No test suite was run (operator constraint for compute
reasons). No live model provider was called.

## Verdict

**Not ready for an agent florist season.** The direct sale itself is real - it settles
cash, inventory and buyer standing, enforces daily bunch capacity, and ignores caller
prices - but the lens fails at three load-bearing points:

1. **The agent cannot observe its farm once it owns flower bunches.** `buildObservation`
   throws `NON_BUSHEL_LOT` from the sales slice, which calls `spotQuoteForLot` without
   the ornamental allowance. This is a run-ending blocker, not a cosmetic gap.
2. **The standing-scaled florist premium never reaches cash on harvested bunches.**
   Settlement takes `min(booked lot value, channel quote)`, and a harvested bunch lot is
   booked at or below the catalog reference price, so the quote (premium included) is
   discarded. The same lot prices at 650c/bunch at standing 50 and standing 75; only a
   zero-book lot shows 709c vs 738c.
3. **The `flower_cull` outlet is dead for its only accepted grade.** A `cull` lot is
   refused by the shared food-safety gate as `UNSOUND_LOT`, a code the tool layer does
   not register, so the dispatcher reports `HARNESS_ERROR` instead of a domain refusal.

Working pieces: capacity is enforced with an explicit `CAPACITY_EXCEEDED`; forged
price/grade/value/premium arguments are echoed in `ignoredArgs` and change no balance;
labour posts as a balanced cash debit; and the standing update is persisted where the
next sale reads it.

## Probe harness

All probes are inline (`bun -e`), fixed-seed, and run against the real catalog, engine and
dispatcher. Shared preamble (`P0`):

```sh
bun -e "$(cat <<'EOF'
import { createRun } from './src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
import { computeNav } from './src/farmbench/engine/scoring.ts';
const run = await createRun({ seed: '1' });            // repeated with seed '2'
const cooler = { id: 'flower_cooler', name: 'Flower cooler', capacity: 2400,
  capacityUnit: 'bunch', condition: 100, resaleValueCents: 500000,
  fullResaleValueCents: 500000, bunchCapacity: 2400, holdingTempC: 3.5,
  holdingRhPct: 92.5, infrastructureAssetId: 'flower_cooler_asset' };
const mkLot = (id, valueCents, grade = 'florist_a', quality = undefined) =>
  ({ id, productId: 'cut_flowers', quantity: 100, unit: 'bunch', valueCents,
     grade, ...(quality === undefined ? {} : { storageQuality: quality }) });
EOF
)"
```

Each stage document quotes its stage-specific body (`P1`..`P8`) on top of `P0` and the
exact observed output. Every probe was run under **seed `1` and seed `2`**; the direction
of every result is identical across the two seeds (exact quotes differ only where a
seeded draw is involved, e.g. the florist demand cap 249 vs 211).

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | dead/missing (observation crashes; channel read works) |
| 2 Accepted grades | [stage-2-accepted-grades.md](stage-2-accepted-grades.md) | works for `florist_direct`; dead/missing for `flower_cull` |
| 3 Standing premium | [stage-3-standing-premium.md](stage-3-standing-premium.md) | advisory-only in effect (helper is wired, cash is capped) |
| 4 Daily bunch capacity | [stage-4-daily-bunch-capacity.md](stage-4-daily-bunch-capacity.md) | works |
| 5 Bunching labour | [stage-5-bunching-labour.md](stage-5-bunching-labour.md) | works (detached wage literal) |
| 6 Standing feedback | [stage-6-standing-feedback.md](stage-6-standing-feedback.md) | works with a silent default (no delivery obligation) |
| 7 Catalog and tool wiring | [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | works (cull outlet fails at settlement) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | partial - cash posts, premium net of labour unreachable, full year blocked |

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md)

## What was not run, and why

- **No test suite** (`bun test`, golden, property). Operator constraint.
- **No full 365-day replays.** The lens is blocked before a full year can be meaningful:
  the first flower bunch lot makes `get_observation` fail (stage 1), so a 365-day flower
  run cannot produce a single valid post-harvest observation. The committed scripted-year
  artifact (`docs/reference/scripted-year-baseline.json`) records all three reference seeds
  as unprofitable (-23,045,970 / -27,508,202 / -16,597,981 cents profit, per
  `lat.md/validity-evidence.md`), and it is cited as the committed-artifact bound rather
  than re-run. Each probe instead exercises the exact stage on the live dispatcher for a
  few rounds, which is the lightweight runtime evidence the compute constraint allows.
- **No live model provider.** The persona was played as fixed-seed dispatcher calls.
