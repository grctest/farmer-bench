# Stage 10 — Profit, invariants and repeatability

**Gate result:** Exposed ✓ (generic tick/NAV) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional**; economic verdict **Not verifiable** (source-only).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon; a second season would be needed to prove lot identity and expense persistence. **source-verified** current code; **committed-artifact** figures from `README.md:3` (whole-farm scripted reference, not a flower input result). No fixed-seed flower season was run; **runtime-probed: none**.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Fixed four-phase clock, 16-system tick order, invariants each tick | `tick.ts#CANONICAL_SYSTEM_ORDER:26-43`, `#runTick:80-106`, `assertStateInvariants:102-104` | source-verified | Repeatable ✓ (generic) |
| Input expense/ledger posts and NAV reconcile for known SKUs | `input-market.ts:938`; `ledger.ts#postLedgerEntry:141`; `scoring.ts#computeNav:757`, `#scoreFarmRun:968` | source-verified | Settled ✓ (generic) |
| Seed lot identity/consumption persists across ticks for known crops | `input-market.ts:1255-1370`; `state/invariants.ts:102` | source-verified | Repeatable ✓ (generic) |
| No flower SKU → no deposit, no lot, no expense, no flower stand | `catalog/data/products/`; `economics.ts:239`; `input-market.ts:1255` | source-verified | **Settled ✗** (SEED-01) |
| `cropEconomicIndicators`/`provenanceGaps` null/empty for flower crops | `economics.ts:167,203` | source-verified | Effective ✗ (SEED-07) |
| Whole-farm reference is not a flower input result | `README.md:3` | committed-artifact | Economic **Not verifiable** |
| Guard paths fail safely generically but wrong-crop lot bypass remains | `input-market.ts:553,609,971,1267,1324` | source-verified | Partial (SEED-04) |

## Full trace

- **Public tool / action + schema.** A full flower input season would use `order_input` (seed/plug), `get_observation`, `plant_field`, `cancel_input_order`, `get_crop_guide`, `end_phase`/`end_day`. Only generic versions exist and none accepts a flower SKU.
- **Registration / availability predicate.** `registry.ts:578,635,714,736`; `invokeTool:832` enforces phase/budget/idempotency/rollback. No flower input path reaches them.
- **Handler.** Per-stage handlers in stages 1–9; no flower handler in `placeInputOrder:532` or `deliverDueInputOrders:976`.
- **Engine mutation.** Generic order/delivery/gate/consume functions run for existing SKUs only.
- **Scheduler / Night caller.** `tick.ts:26-43`; Morning `deliverDueInputOrders:976`; finance/scoring slots.
- **Persisted state and invariants.** `state.scheduled`, `state.inventory`, `state.finance`, `state.extendedSystems.inputMarket*`; `assertStateInvariants:102`. No flower state.
- **Observation / alert.** `buildObservation:2280`; no flower seed observation.
- **Ledger / NAV settlement.** `postLedgerEntry:141`, `computeNav:757`, `scoreFarmRun:968` live but no flower expense or lot.
- **Exact symbols.** `tick.ts:26,80,102`; `input-market.ts:532,938,976,1255,1297,1355`; `ledger.ts:141`; `scoring.ts:757,968`; `economics.ts:167,203`; `README.md:3`.

## Defects

All 10 stages fail their flower-input gate. SEED-01/SEED-02 are core-loop blockers; SEED-03…SEED-06 are High identity/pricing/plumbing gaps; SEED-07…SEED-10 are observability/guard gaps. Economic verdict is **Not verifiable** because no flower SKU price, expense or bunch yield can be reconciled in source.
