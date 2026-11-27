# Stage 7 — Profit (maintenance-shop farmer)

**Stage verdict: Not verifiable.** Technical support for parts, scheduling, repair and wear is source-verified. Uptime-per-dollar economics are not: no runtime probe and no shop-specific counterfactual lane exist.

**Recorded context (not probed):** seed `1` example, `standard` and `realism_v1`, horizon 365 days.

## Evidence matrix

| Question | Evidence source | Evidence class | Result |
|---|---|---|---|
| Do parts/service/repair post real cash? | `orderParts`, `openRepairJob`, `completeRepairJob`, `postLedgerEntry` | source-verified | Yes |
| Does breakdown avoidance change production? | `createMachinerySystem` → `applyMachineWear`/`rollBreakdown` → paused orders | source-verified | Yes |
| Does condition reach NAV? | `machinery.ts#withRecomputedResale` (one caller), `events.ts:507` (bypass) | source-verified | Partially; event damage stale (MSH-12) |
| Is there a preventive-vs-reactive counterfactual? | `V6_PERSONA_LENSES` (`lifecycle-drivers-environmental.ts:1589`) has no shop lane | source-verified + committed-artifact | No |
| Is seed 1 profitable? | committed reference checker | committed-artifact / historical | Seed 1 unprofitable generically; not shop-specific |

## Complete trace

`scoreFarmRun` (`src/farmbench/engine/scoring.ts:968`) reads machinery resale/condition through its NAV buckets; because event damage leaves resale stale, the score overstates terminal asset value after a breakdown event. Cash parts/service/repair debits post once through `postLedgerEntry` (`src/farmbench/engine/ledger.ts:141`) with balanced ledgers. No careful-vs-reactive control was run, and no published lane prices a shop mechanic, so uptime economics cannot be asserted.

## Findings raised in this stage

- **MSH-10 (High, design):** missing shop-specific counterfactual; see [findings-and-fixes.md](findings-and-fixes.md).
