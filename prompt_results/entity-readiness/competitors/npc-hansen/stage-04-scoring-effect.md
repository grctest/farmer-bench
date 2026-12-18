# Stage 4 - Scoring effect of `npc-hansen` capacity

**Fixed context (recorded, not probed):** seed `1`; ruleset `realism_v1`; opening `standard` (`CANONICAL_OPENING_ID`); horizon 365 days / 1 crop year / 1,460 ticks. No runtime probe was authorized or performed; no tests or check chain were run.

**Evidence classes:** *source-verified*, *committed-artifact*, *runtime-probed* (none), *historical*.

## Verdict: partially functional - the lever fires, but as an undisclosed constant

`scoreFarmRun` does apply `npcCapacityNavAdjustmentCents` and returns unchanged NAV when no arena exists, so the previously reported dead lever is genuinely wired. In the shipped arena, however, occupancy is always exactly 100%, so the adjustment is always the maximum 20 bps of NAV - a constant, not an occupancy signal. It is written into `environmentalQuality` after `computeNav`/`forcedLiquidationBreakdown` have folded their haircuts, it is applied to the opening state as well as the terminal state, and it is invisible to `get_nav_breakdown`, `computeNav` and `NAV_BUCKET_PRODUCERS`. It therefore creates a second NAV authority rather than a priced NPC capacity effect.

## Intent read from the design docs

- `lat.md/architecture.md` ("Run scoring"): `scoreFarmRun` folds the same NAV components twice (holding and forced) at opening and terminal; `bankruptcyReason` is authoritative; an elevator-occupancy adjustment is folded into the `environmentalQuality` bucket before profit is `terminal.total - opening.total`; `SCORING_POLICY_HASH` pins every score-affecting policy input.
- `lat.md/scoring.md` ("NAV and outcomes" and "Bucket producers and basis labels"): `NAV_BUCKET_PRODUCERS` records the producer seam for every optional `NavBreakdown` field; all have a live writer; `NAV_BUCKET_BASES` labels each bucket's basis. `FORCED_LIQUIDATION_HAIRCUTS` is the sole liquidation authority and `environmentalQuality` has a haircut of `0` because it is book-only.
- `lat.md/enterprise-economics.md` ("Ancillary income"): custom work is capped and priced through `ancillaryIncomeCents`/`cappedAncillaryIncomeCents`; `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` is the published NPC-capacity constant.

## Evidence matrix

| Gate | Claim | Verdict | Evidence class | Exact symbol |
|---|---|---|---|---|
| Exposed | The adjustment is reachable through the published score, not a tool argument | verified | source-verified | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Reachable | Gated on `state.competitors` and a positive NAV | verified | source-verified | `#npcCapacityNavAdjustmentCents` (line 1255) |
| Executed | Applied to opening holding/forced and terminal holding/forced | verified | source-verified | `scoreFarmRun` lines 1317-1342 |
| Effective | Changes the reported NAV/score | verified | source-verified | `#withNpcCapacityAdjustment` adds to `environmentalQuality` and `total` |
| Effective | Absent arena is bit-identical | verified | source-verified | `#npcCapacityNavAdjustmentCents` returns `0`; `#withNpcCapacityAdjustment` returns the same object for `0` |
| Effective | Adjustment varies with real occupancy | **no: always 20 bps** | source-verified | slots are 5,000/5,000 every day (stage 3) |
| Observable | Disclosed through `get_nav_breakdown` / observation | **no** | source-verified | `computeNav`/`computeDetailedNav` do not call the adjustment; `NAV_BUCKET_PRODUCERS` does not name it |
| Settled / durable | Consistent with the dual-basis haircut policy | **no** | source-verified | `FORCED_LIQUIDATION_HAIRCUTS.environmentalQuality = 0`, but the adjustment is injected after the fold |
| Repeatable | Deterministic | verified | source-verified | pure function of slots and NAV |

## Complete trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Public tool / action and exact schema | No dedicated tool. The score is produced by `scoreFarmRun` on run results/manifests; the agent-visible NAV reads are `get_nav_breakdown` (`observability` domain, order 6.6) and the `nav` observation. `end_phase` advances the state that is later scored. | source-verified |
| Registration and availability predicate | `get_nav_breakdown` is a read-only `'*'` tool with no prerequisite; the scoring function is internal to the engine. | source-verified |
| Handler | `scoreFarmRun(openingState, terminalState, outcome?, pricers?)` -> `computeNav` / `forcedLiquidationBreakdown` -> `npcCapacityNavAdjustmentCents` -> `withNpcCapacityAdjustment` -> `{opening, terminal, profitCents, profitable, outcome, openingBases, terminalBases, ...}`. | source-verified |
| Engine mutation | None (pure). | source-verified |
| Scheduler / Night caller | Season attempt scoring (`src/farmbench/season/attempt.ts`) and snapshot/leaderboard paths consume the breakdown; no tick caller. | source-verified |
| Persisted state and invariants | Breakdown travels in run results/manifests (`src/farmbench/runner/results.ts` schemas). No state invariant covers it. | source-verified |
| Observation / alert | Not surfaced by `get_nav_breakdown`; the adjusted totals appear only in the score record. | source-verified |
| Ledger / NAV settlement | `-round(navTotal x bps/10,000)`, `bps = round(occupancy x 20)`, `occupancy = min(1, booked/capacity)` over the seven slots. Opening adjustment is computed from the opening holding total and applied to both opening bases; terminal adjustment is computed from the selected terminal basis and applied to both terminal bases. | source-verified |
| Exact source symbol | `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents`, `#withNpcCapacityAdjustment`, `#scoreFarmRun`; constant `src/farmbench/engine/competitor-arena.ts#NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` | source-verified |

## Arithmetic

- Occupancy: `35,000 / 35,000 = 1` -> `bps = 20` -> adjustment `= -0.2% x NAV`.
- On the committed seed-1 reference opening mark of `35,110,638` cents (committed artifact, ruleset labelled `standard`) that is `-70,221` cents. Whether that artifact already includes the adjustment cannot be established without a probe.
- Because both opening and terminal are adjusted, the reported profit is `(terminal - opening) x 0.998`: a losing run looks less bad and a winning run looks less good. There is no absolute capacity cost.

## Findings

- **NH-11 (Medium)** - the NPC capacity NAV adjustment is a constant 20 bps post-hoc write into `environmentalQuality`, outside `computeNav`/`forcedLiquidationBreakdown` and `NAV_BUCKET_PRODUCERS`, applied to the opening state and to both bases using one basis's amount, and it bypasses the forced-basis haircut policy (which prices `environmentalQuality` at 0 for positive value but preserves negative write-downs). Fix: `src/farmbench/engine/scoring.ts` - either make it a named `NavBreakdown` bucket with a producer entry and a basis label, compute it per basis from that basis's total, and apply it only to the terminal state, or price an absolute per-booked-day opportunity cost instead of a percentage of NAV. Regression: positive - `get_nav_breakdown` and `scoreFarmRun` agree on the bucket for an arena run, and a no-arena run is byte-identical; negative - the adjustment never exceeds 20 bps and never applies to opening.

Runtime behaviour is **not re-probed**.
