# Stage 13 - Profit, invariants and repeatability (sugar beet)

**Stage question:** Can a fixed-seed 365-day sugar-beet year reconcile seed, N, lime, weed/defoliation, fuel, freight, insurance and custom work through a graded sale, receivables, inventory and NAV, then repeat with the 3-year rotation durable and guard paths failing safely - without inferring profitability from the reference gross?

**Evidence class:** source-verified for wiring; **economic result not established** (no run). Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | All stage tools registered. |
| Reachable | Pass | source-verified | Opening farm supports field work. |
| Executed | Partial | source-verified | Components wired; whole year not executed. |
| Effective | Partial | source-verified | Sugar/tare/clamp/plow move realised value. |
| Observable & recoverable | Pass | source-verified | Observation, alerts, deadlines. |
| Settled & durable | Pass | source-verified | Ledger/NAV/invariants survive tick/year. |
| Repeatable & economical | **Not established** | - | Requires a fixed-seed run; none performed. |

## Evidence matrix

- Tick: `src/farmbench/engine/tick.ts#runTick`.
- Observation: `src/farmbench/engine/observe.ts#buildObservation`.
- Ledger: `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Scoring: `src/farmbench/engine/scoring.ts#scoreFarmRun`; `scoring-nav-helpers.ts`.
- Invariants: `state/invariants.ts#assertStateInvariants`.
- Rotation durable: `ROTATION_INTERVAL_YEARS.sugar_beet = 3`; history bounded to four seasons.
- Plow durable: `field-history.ts:791` `sugar_beet_plow_due`; set at harvest; carried by `plowObligationResumeDecision`.
- Guard paths: late planting void 0.7; frozen clamp x3; overlong clamp sucrose/tare decay; without a buyer 0.8 fallback.
- Reference gross: 35 t/ac x 4,800 c/t = 168,000 c/ac paper.

## End-to-end trace

1. **Tools** - plant, fertilise, spray/weed, harvest, store/protect, sell.
2. **Schema/registration** - `TOOL_REGISTRY` filtered by `availableToolsForState`.
3. **Handler** - registry group handlers.
4. **Engine mutation** - agronomy, crop completion, storage, market systems.
5. **Scheduler/Night** - scheduler + nightly passes.
6. **Observation** - `buildObservation`, alerts.
7. **Ledger/NAV** - `postLedgerEntry`, NAV helpers.
8. **Invariants** - `assertStateInvariants`.

## Source-verified specifics

- The paper gross is an upper bound: tare shrink (4-20%), sugar value factor (0.75-1.2, upward capped per SB-01), clamp loss, and the next-season plow penalty (0.85 planting factor) all reduce realised revenue.
- Rotation, pathogen pressure and the plow marker persist across the year boundary, so a second season is structurally supported.

## Gaps

- **Economic viability: not established.** No fixed-seed run executed (prohibited: no `bun test`, no live provider).
- Whole-year reachability (opening cash to buy seed/fertilizer) not executed.
