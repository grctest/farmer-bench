# Stage 13 - Profit, invariants and repeatability (potato)

**Stage question:** Can a fixed-seed 365-day potato year reconcile seed, N, lime, protection, fuel, curing/cellar, freight, insurance and custom work through a graded sale, receivables, inventory and NAV, then repeat with the 3-year rotation and mandatory plow durable and guard paths failing safely - without inferring profitability from the reference gross?

**Evidence class:** source-verified for wiring; **economic result not established** (no run executed). Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | All stage tools registered. |
| Reachable | Pass | source-verified | Opening farm supports field work. |
| Executed | Partial | source-verified | Components wired; whole-year path not executed. |
| Effective | Partial | source-verified | Grade/blight/storage/plow move realised value down. |
| Observable & recoverable | Pass | source-verified | Observation, alerts, deadlines. |
| Settled & durable | Pass | source-verified | Ledger/NAV/invariants survive tick and year. |
| Repeatable & economical | **Not established** | - | Requires a fixed-seed run; none performed. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Tick orchestrates systems | `src/farmbench/engine/tick.ts#runTick` | source-verified | confirmed |
| Observation built per tick | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | confirmed |
| Ledger posting | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | confirmed |
| Scoring includes assets/liabilities | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `scoring-nav-helpers.ts` | source-verified | confirmed |
| Invariants across tick/year | `state/invariants.ts#assertStateInvariants` | source-verified | confirmed |
| Rotation durable | `ROTATION_INTERVAL_YEARS.potato = 3` + field history bounded to 4 seasons | source-verified | confirmed |
| Plow durable | plow marker set at harvest, held across year boundary (`PLOW_OBLIGATION_HISTORY_MARKERS` `field-history.ts:788`) | source-verified | confirmed |
| Reference gross is paper | 550 cwt/ac x 1,200 c/cwt = 660,000 c/ac (`potato.json`) | source-verified (arithmetic) | confirmed as paper only |
| Guard paths fail safely | late planting void 0.7; blight -> sample; no cure -> lower storability; warm cellar -> multiplier up to 3 | source-verified | confirmed |

## End-to-end trace

1. **Tools** - the full season chain (plant, spray, fertilise, harvest, store, sell).
2. **Schema/registration** - registry entries in `TOOL_REGISTRY`, filtered by `availableToolsForState`.
3. **Handler** - per-tool handlers in the registry groups.
4. **Engine mutation** - agronomy, crop completion, storage, market systems.
5. **Scheduler/Night** - work-order scheduler and nightly passes (`labor-system.ts#runNightDomainPasses`).
6. **Observation** - `buildObservation`, alerts.
7. **Ledger/NAV** - `postLedgerEntry`, NAV helpers.
8. **Invariants** - `assertStateInvariants`.

## Source-verified specifics

- The reference gross of 660,000 c/ac is not realised revenue: grade discount (sample 0.15), the <=1 value factor, the 1-12%/30-day storage loss, blame blight (quality down to 0.4), and the plow duty (0.85 next-year planting penalty) all reduce it.
- Rotation and plow are enforced economically and across the year boundary, so a second season is structurally supported.

## Gaps

- **Economic viability: not established.** No fixed-seed 365-day run was executed (prohibited: no `bun test`, no live provider). Source-derived arithmetic can show the reference is an upper bound, not that any seed is profitable.
- Whole-year reachability (cash to buy seed/fertilizer at opening) was not executed.
