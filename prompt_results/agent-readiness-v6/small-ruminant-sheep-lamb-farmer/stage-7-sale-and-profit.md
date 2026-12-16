# Stage 7 - Sale and profit

Verdict: **Fully functional** technically; **economic result not established**.

Goal: wool/lamb product sales, processing, live cull/auction/processor delivery, `send_to_processing`, with all-outlet gate parity, caller-price rejection, unit integrity, processor capacity, and a 365-day margin.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Product sale | `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:461`), species resolved by `speciesForLivestockProduct` (`:128`); caller price keys ignored via `PRODUCT_PRICE_ARGS` (per `lat.md/tool-plumbing.md#Livestock sales and processing`) | source-verified |
| Live cull/auction/processor | `manageLivestockDepth` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:189`) with engine-owned auction reserve/shrink; `send_to_processing` in `marketsToolEntries` | source-verified |
| Unified gate | `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:471`) with `LIVESTOCK_SALE_GATE_CODES` and `livestockSaleEnablingTool`; `procedureAdjustedSaleCents` (`:145`) prices procedure history | source-verified |
| Processor capacity | `processorSlotLedgerKey` + `withProcessorSlotBooking` refuse an over-capacity load before head/value removal | source-verified |
| Value integrity | `removeHeadAndValue` (`livestock-value.ts`) keeps `valueRemoved + remaining == starting`; one-writer cull/auction/mortality paths | source-verified |
| Units | lb for wool, head for live, kg for carcass; integer lot quantities enforced by `assertNonNegativeInteger` | source-verified |
| Cash vs receivables | scheduled pickups settle on due dates; forward/deferred contracts book receivables settled at Night | source-verified |
| NAV | `scoreFarmRun` prices inventory, livestock and structures in both bases | source-verified |
| Margin | requires the fixed-seed run - not produced here | not established |

## Gate results

- Exposed: pass - one entry per outlet, no duplicate registrations.
- Reachable: pass - head/lot + market window.
- Executed: pass - gates run before any removal.
- Effective: pass - every outlet shares the same gate; prices are engine-derived.
- Observable: pass - refusal codes specific, with enabling tool.
- Settled/durable: pass - once-keyed settlement and persisted movements.
- Repeatable: pass - second shear/sale cycle reuses the annual gate.
- Economical: **not established** without runtime evidence.

No findings at this stage.
