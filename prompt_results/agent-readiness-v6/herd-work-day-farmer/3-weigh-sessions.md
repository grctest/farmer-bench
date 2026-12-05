# Stage 3 — Weigh sessions

Gate verdict: **Partially functional** (source-verified). Seeded reading, one-time completion, and downstream weight consumption are live; the session can complete with no herd present and stamps adult defaults as measurements.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_herd_work action=weigh` + `sessionId|session_id` M/A/E | order 116.1 | `runWeighSession(state,sessionId,seed)` | herd `avgWeightKg`, BCS history append, session complete, direct-chore count | tick condition recompute | herd avgWeight/conditionScoreHistory | result avgWeightKg/hours/chore counts | overtime ledger only if chore cap exceeded | `engine/herd-work.ts:329-405 runWeighSession`; `tools/registry/herd-work.ts:153-163` | source-verified | Executed~ |

## Trace
- Reading: `avg = round((herd.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[species] ?? 80) × (0.97+noise×0.06))`, noise `uniform(seed,'livestock.condition',day,'weigh:<session>',0)` (`:343-356`). No caller weight argument exists ✓ ("no caller weight may invent performance" holds at the tool surface).
- **HW-C1 missing herd check:** unlike trim/drench (`:422,:467 UNKNOWN_HERD`), weigh only looks up `weighed` optionally; if the herd was sold/depopulated after booking, `weighed===undefined` → avg computed from 80kg fallback, session marked complete, chore recorded, `OK` returned, livestock map no-ops. Fee already paid at booking; agent gets a meaningless reading for a gone herd.
- **HW-C2 default-weight stamping:** species defaults are adult cull weights (`livestock-breeding.ts:114-122`: cattle 600, feedlot 500, sheep 80, swine 100, poultry 2). An unweighed young herd (avgWeightKg absent) is stamped ≈600kg×(0.97–1.03) at first weigh and thereafter priced as an adult in cull/auction book-value paths that consume `avgWeightKg` (e.g. `defaultCullPriceCentsPerHead:146-165`, auction book value). Species-specific (HW-05 ✓) but age-blind — measurement invention by engine default, Medium.
- One-time: `session.complete` → `ALREADY_CONTAINED` on repeat (`:340`); wrong-kind → `WRONG_SPECIES` (misleading code for kind mismatch, Low, shared by trim/drench). Completion gate (due/operator/phase-hours) applies ✓. BCS history seeded only when herd exists and head>0 (`:359-369`) via `nextBcsHistory(...,night:true)` — bounded history append verified.
- Downstream: tick `bodyConditionScore(avgWeightKg ?? startWeight, capWeight)` (`livestock-tick-helpers.ts:290-293`) — weigh stamp feeds condition; sale value feeds via herd value/avgWeight consumers (existence verified; exact auction price path not re-priced here).

## Gate assessment
Exposed ✓, Executed ✓~, Effective ~ (HW-C2), Observable ✓ result payload, Settled ✓ (overtime once-keyed per phase count), Repeatable ✓ new booking required per weigh (cap 24 sessions total — season-long repeat weigh programme exhausts cap; note in stage 7).
