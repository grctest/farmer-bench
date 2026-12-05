# Stage 4 — Drench decisions

Gate verdict: **Partially functional** (source-verified). Fabricated FEC **cannot** bypass the decision any more (derived-or-refuse, caller FEC echoed ignored) — prompt's key concern is resolved; but product identity is open-ended and free.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_herd_work action=drench` + `sessionId`, `product|product_id`, optional `fecEpg|daysSinceFec` (ignored) M/A/E | order 116.1 mutating gate | tool `derivedFec` (`herd-work.ts:25-76,176-222`) → `runDrenchDecision` | session complete, resistance+lastProduct, treatment appended, chore | withdrawal consumed by sale gate | `drenchResistance`, `treatments[]` | efficacy/resistance/withdrawal/residue list in result | booking fee paid earlier; **no product cost/inventory debit** | `engine/herd-work.ts:448-559 runDrenchDecision`; `engine/livestock-husbandry.ts:949-990 drenchEfficacy` | source-verified | Executed/Effective~ |

## Trace
- Derived FEC (prompt-critical): handler ignores caller `fecEpg/daysSinceFec` (echoed `ignoredArgs` on both success and failure, `:180-221`) and derives from (a) `herd.parasiteProgramme{fecEpg,lastFec*}` or (b) latest completed `fec` health-task result×1500 (`:41-76`). Neither → `PRECONDITION_FAILED` + `enablingTool:'run_herd_diagnostic'` ✓. Fabricated FEC cannot bypass — verified fix vs older audit concern.
- Efficacy/resistance: `drenchEfficacy{daysSinceFec,fecEpg,product,lastDrenchProduct,refugiaShare:0.1}` → 0.95 targeted+rotated / 0.6 blind-refugia / 0.45 repeat-no-refugia etc. (`livestock-husbandry.ts:956-990`); resistance accumulator ±selection pressure + seeded 10% bump, clamped [0,1] (`herd-work.ts:493-501`); `lastDrenchProduct` persisted but not exposed in status (stage 1 gap).
- **HW-D product gate:** species check only `if rule found` (`:470-475`); unknown product strings pass with withdrawal default 56 ticks (`:508`). No closed catalogue, no dose, **no inventory consumption** — product argument is a free label that only drives rotation/efficacy arithmetic. Any string (`'wormer'`, `'magic'`) drenches; rotation between two invented labels refreshes the 0.95 targeted branch. Medium.
- Treatment/withdrawal: `recordTreatment(herdId,product,clock.ticks,withdrawalTicks,undefined,sessionId)` (`:509-516`; validity in `livestock-health.ts:142-170`, id `TRT-<herd>-<tick>-<sessionId>` unique per session) appended to herd — sale gate `saleGateForHerd/withdrawalTicksRemaining` consumes it at every outlet (biosecurity audit stage 5) ✓ propagation verified by caller chain.
- Completion gate + one-time (`ALREADY_CONTAINED`) ✓; wrong-kind code `WRONG_SPECIES` (shared Low).

## Gate assessment
Exposed ✓, Reachable ✓ (diagnostic enabling path named), Executed ✓, Effective ~ (HW-D), Observable ✓ (efficacy/rotation/withdrawal/residue products returned), Settled ~ (booking fee only; product free).
