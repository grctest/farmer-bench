# Stage 7 -- Profit

Reconcile seed, machine/operator time, fuel/wear, establishment loss, replant, yield and
NAV; repeat a planting-to-stand cycle and cross a year boundary.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | settlement tools registered |
| Reachable | pass | market/ledger paths |
| Executed | pass | `postLedgerEntry`, `computeNav` callers exist |
| Effective | not verified | no run |
| Observable/recoverable | pass | cost/price readouts |
| Settled/durable | pass (source) | ledger + NAV |
| Repeatable/economical | **not verifiable** | requires a 365-day run |

## Trace

- Seed cost: `varietySeedCostCentsPerAcre` (`catalog/varieties.ts:142`), `provisionalCropSeedCostCents`
  (`registry-work-order-planting.ts:1029`).
- Fuel/wear: `machinery.ts` (`:214`, `:236`) with `trafficOverride` uplift.
- Settlement: `postLedgerEntry` (`ledger.ts`), `computeNav` (`scoring.ts`).
- Source symbol: `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `src/farmbench/engine/scoring.ts#computeNav`.
- Evidence class: **source-verified** for wiring; economic result **not verified**.

## Result

Not verifiable in a source-only audit. Technical support for a repeatable cycle exists;
profitability of population/downforce tuning is not established by source and would not be
established by seed 1 or the generic reference year.
