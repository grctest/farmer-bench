# Stage 11 — Profit, invariants and repeatability

**Gate result:** Exposed ✓ (generic tick/NAV) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional**; economic verdict **Not verifiable** (source-only).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon; a second season would be required to prove costs/assets/margin reconcile at the year boundary. **source-verified** current code; **committed-artifact** whole-farm reference from `README.md:3`. No fixed-seed flower season was run; **runtime-probed: none**.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Fixed four-phase clock, 16-system tick order, invariants each tick | `tick.ts#CANONICAL_SYSTEM_ORDER:26-43`, `#runTick:80-106`, `assertStateInvariants:102-104` | source-verified | Repeatable ✓ (generic) |
| Ledger/NAV/scoring reconcile for known crops | `ledger.ts#postLedgerEntry:141`; `scoring.ts#computeNav:757`, `#scoreFarmRun:968`, `#terminalNavAssessment:1292` | source-verified | Settled ✓ (generic) |
| No flower catalog enterprise, no bunch price, no flower cost stack | `economics.ts:61,89,123,167`; `schemas.ts:43`; `work-orders.ts:16` | source-verified | **Effective ✗** (FBE-01…05) |
| No demand-capped flower sales or receivables | `direct-channels.ts:47`; `timing-curves.ts:968`; `market-sale-paths.ts:20` | source-verified | Settled ✗ (FBE-06) |
| No flower asset in NAV at year boundary | `infrastructure-assets.ts:133`; `scoring.ts:757,1484` | source-verified | Settled ✗ (FBE-09) |
| Published whole-farm profit/NAV is not a flower result | `README.md:3` | committed-artifact | Economic **Not verifiable** |
| Guard paths fail safely generically but no flower-specific guards | `dispatcher.ts:832`; `market-sale-paths.ts:123`; `lender.ts:661`; FBE-10 | source-verified | Partial |

## Full trace

- **Public tool / action + schema.** A full flower enterprise year would use crop/input tools, a flower cut, four graded bunch sales, cooler/packing postings and `end_phase`/`end_day`; only generic versions exist and none has a flower caller.
- **Registration / availability predicate.** `registry.ts:578,635,714,736`; `invokeTool:832` enforces phase/budget/idempotency/rollback. No flower path reaches them.
- **Handler.** Per-stage handlers in stages 1–10; no flower branch in `crop-completion.ts:2394` or sale handlers.
- **Engine mutation.** Generic ledgers, night passes and scoring run for existing crops only.
- **Scheduler / Night caller.** `tick.ts:26-43`; `scheduler/index.ts:234`; `labor-system.ts#runNightDomainPasses`.
- **Persisted state and invariants.** `FarmState.fields`, `inventory`, `ledger`, `market`, `infrastructure`, `extendedSystems`; `assertStateInvariants:102`, ledger balance and catalog-reference checks. No flower state.
- **Observation / alert.** `buildObservation:2280`; no per-cut revenue, cost, cull share, demand headroom or margin.
- **Ledger / NAV settlement.** `postLedgerEntry:141`, `computeNav:757`, `scoreFarmRun:968` live but no flower sale, cost or asset to reconcile.
- **Exact symbols.** `tick.ts:26,80,102`; `ledger.ts:141`; `scoring.ts:757,968,1292,1484`; `economics.ts:61,89,123,167`; `README.md:3`.

## Defects

All 11 stages fail their flower-enterprise gate. FBE-01/FBE-02 are core-loop blockers; FBE-03…FBE-06 are High cost/revenue/demand gaps; FBE-07…FBE-10 are observability/settlement/NAV gaps. Economic verdict is **Not verifiable**: no bunch-basis paper gross exists, no realised margin can be sourced, and the whole-farm reference is a committed-artifact for a different enterprise set.
