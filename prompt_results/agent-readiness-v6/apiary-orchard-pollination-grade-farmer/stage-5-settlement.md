# Stage 5 — Settlement

**Verdict:** Fully functional. Fruit lots grade and settle once at the state-derived value, the apiary fee pays once, and NAV holds both enterprise buckets without a double credit.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Single graded fruit lot | `src/farmbench/engine/perennial-blocks.ts#harvestBlock:462`; `crop-completion-harvest.ts` | source-verified | pass |
| Pollination in settled value | `crop-completion-harvest.ts:1037-1048` | source-verified | pass |
| Apiary fee once | `src/farmbench/engine/bees.ts:1538-1558` | source-verified | pass |
| NAV buckets once | `src/farmbench/engine/scoring.ts#computeNav:757` (`apiary`, `perennial`) | source-verified | pass |

## Complete trace

- **Exposed:** sale and NAV read tools registered once; no shadow settlement.
- **Reachable:** calls require a real graded lot and accepted contract; caller prices ignored.
- **Executed:** `settledValueFactor` multiplies harvestPollination once; apiary settlement posts one fee/cost.
- **Effective:** both enterprise values consume persisted truth; all sale outlets use the same grade gates.
- **Observable/recoverable:** `get_nav_breakdown` and apiary status disclose both buckets.
- **Settled/durable:** `ALREADY_HARVESTED`/`settled` guards prevent double settlement across ticks/year boundaries.
- **Repeatable/economical:** a second cycle re-contracts and re-harvests; economic payback not re-probed (F106-01 limits orchard payback).
- No open settlement finding.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `contractBloomSpray`, `rentedHivesForField`, `harvestBlock`, `settledValueFactor`, `computeNav`. Historical stage analysis above is retained.
