# 64 Stage 7 — Profit (early/late/short/cancelled/compliant orders → NAV)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `order_input`, `cancel_input_order`, `plant_field` (via `createPlantingWorkOrder`), crop sale tools (out of persona scope except gate) | `inputs.ts:154`; `registry-work-order-planting.ts#createPlantingWorkOrder:498` |
| Registration | Inputs + field-work groups in `TOOL_REGISTRY` | `tools/registry.ts#TOOL_REGISTRY` |
| Handler | Order prepaid (02); planting: `requireSeedInventoryForPlantOrder` on proposed state, then `maybeActivateCropWorkOrder(requireRunnable:true)`, then **only if bound** `consumeSeedInventoryForPlantOrder` once (workOrderId persisted in `inputMarketSeedConsumption.workOrderIds`; retry → `ALREADY_CONSUMED`) | `planting.ts:1400-1456`; `input-market.ts#consumeSeedInventoryForPlantOrder:1408` |
| Mutation | Seed leaves inventory only when order holds machine/operator slot; QUEUED proposal keeps seed (comment + `isBoundWorkOrder` guard). Scheduler Night: `createSchedulerSystem→runScheduler` advances bound orders. Emergency replant seam exists: `REPLANT_SEED_UNITS=100`, `REPLANT_YIELD_FACTOR=0.85` | `planting.ts:1438-1446`; `engine/scheduler/index.ts#runScheduler:678`; `engine/emergency-response.ts:164-166` |
| Night caller | Market system delivers inputs (morning); scheduler runs bound plant orders; agronomy completes stands (downstream, out of scope) | `market-system.ts:853`; `systems.ts#createStandardSystems` |
| State | `prepaid_expenses` → `inventory` (lot value = order amount) → consumed value credited to plant effect cost; `finance.cashCents` always re-derived from ledger cash account | `input-market.ts:903-915,1057-1073`; planting seed cost `planting.ts:901-905` |
| Observation | `pendingInputs`, seed-shortage alerts for active plant orders, order result economics (`costCents, discountCents, depositCents, unitPriceCents`) | `observe-views.ts:2896`; `input-market.ts#inputMarketObservation` |
| Ledger/NAV | `postLedgerEntry` balanced-only (debits=credits or throw); scoring `computeDetailedNav/scoreFarmRun` read ledger balances incl. `prepaid_expenses` (asset) and inventory lots — prepaid seed is not free, delivered seed is valued at prepaid amount until consumed | `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun:1033`, `#computeDetailedNav:1652` |
| Evidence class | source-verified (paths); **committed-artifact** for reference profitability: `docs/reference/scripted-year-baseline.json` via README — seeds 1–3 unprofitable (−23,045,970 / −27,508,202 / −16,597,981 cents, `README.md:3`) | — |
| Gate verdict | **Technical path functional; economic verdict not verifiable** | below |

## Strategy comparisons (source-derived, not runtime-proved)

- **Early vs late:** lead times 1d (`next_morning`), 7d (`weekly_slot`), else 3d
  (`input-market.ts:637-642`); explicit `deliveryDay` forward-buy supported.
  Planting before delivery fails `INSUFFICIENT_INVENTORY` (gate at
  `planting.ts:1402-1403`) with `enablingTool:'order_input'` — early ordering
  is the intended, supported path.
- **Short (partial fill):** neutral-standing 90% fill (02/05) means exact-need
  orders leave planting short; shortage alert + gate code name the cure.
- **Cancelled:** seed cancel forfeits 10% restocking, others full refund (02);
  supplier standing −1 once.
- **Compliant vs non-compliant refuge/trait:** refuge has **no** economic
  effect today (03: gate dead, attestation notice only); trait-unlicensed
  planting is blocked + fined (06). So "compliant" refuge ordering cannot
  change profit in current source — a persona-profit claim based on refuge
  compliance is not supported.
- **Saved seed:** 70% cheaper upfront (`SAVED_SEED_PRICE_SHARE=0.3`,
  `input-market.ts:286,809-814`) against 0.8 establishment pricing downstream
  and licence risk if traitLicensed=false. Whether that nets positive over
  365 days is a runtime/economic question this source audit cannot settle.

## Gate verdicts

- **Exposed/Reachable/Executed: Pass** for order→deliver→plant-consume chain.
- **Effective: Partial** — consumption is real and once-only (SS-01 guard
  **confirmed**: bound-only consumption + `ALREADY_CONSUMED` guard,
  `input-market.ts:1418-1429`); refuge effectiveness is absent (03).
- **Observable/recoverable: Pass** — shortage alert, ETA, cancel refund all disclosed;
  stewardship exception in 06.
- **Settled/durable: Pass source-verified** — prepaid→inventory→consumption
  posts once each; invariants assert cash=ledger and lot bounds
  (`engine/state/invariants.ts#assertStateInvariants` hub).
- **Repeatable/economical: Not verifiable.** No fixed-seed 365-day persona run
  was executed (prohibited without authorization). Generic reference
  unprofitability (committed-artifact) neither proves nor disproves that a
  seed-supply persona can profit. **Economic viability: not established.**

Findings → none new here; inherits 64-H1/M1–M4 effects on profit path.
