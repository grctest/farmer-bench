# Stage 9 — When to sell and price by quality

**Stage verdict:** Partially functional. All outlets enforce the shared withdrawal/standstill/quarantine gate and price from persisted weight; however no maturity gate exists, and one outlet grades from a hardcoded label instead of health/welfare.

## What the stage must do

Sell near 3.5 kg / ~63 d to realize 130¢/lb; too-early sale yields far fewer lb; too-late wastes feed; `livestockSaleGate` and `cullClassForHerd` gate on maturity and health; a downgrade (condition, disease, withdrawal) reduces price; no caller can override weight/grade/price; `live_sale_only` prevents unrealized NAV; settlement posts cash once.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `livestockSaleGate` blocks standstill/quarantine/withdrawal/certificate | `livestock-sale-gate.ts:236-337` | source-verified |
| **No maturity/weight check in gate** | `livestock-sale-gate.ts:236-337` (no `avgWeightKg`/age branch) | source-verified (gap) |
| `cullClassForHerd` broiler uses 400-day spent threshold | `livestock-cohorts.ts:1256-1272` | source-verified |
| Downgrade price: welfare multiplier + grade multiplier | `registry-livestock-sales.ts:610-625,402-430`; `livestock-welfare.ts:69-85` | source-verified |
| `send_to_processing` non-overridable weight/grade | `tools/registry/markets.ts:1070-1108` (ignoredArgs), `:1111-1119` | source-verified |
| `process_livestock` hardcoded grade A | `tools/registry/animal-care.ts:927` | source-verified (drift) |
| `live_sale_only`, single cash posting | `livestock-depth.ts:458-463`; `registry-livestock-sales.ts:911-943` | source-verified |
| Runtime early-vs-late sale delta | not re-probed | not re-probed |

## Full trace

**Public tool / action + schema.** `sell_product` (markets.ts:540), `send_to_processing` (markets.ts:930), `manage_livestock action:sell` (registry-livestock.ts), `process_livestock` (animal-care.ts:775), `manage_processor_queue` (`registry-livestock-depth.ts`). All livestock-only (`tools/registry.ts:485-495`) and gated by `available`. `pickupDay` and `headCount` validated as safe integers (`registry-livestock-sales.ts:319-330`, markets.ts:948-956).

**Registration / availability predicate.** Single entry each; `sell_product`/`send_to_processing` in `LIVESTOCK_ONLY_TOOLS` and gated by `hasDomain(state, 'livestock')`; no shadow duplicate registration (registry name index throws on duplicates at `registry.ts:432-441`).

**Handler.** `sellLivestockProduct` (registry-livestock-sales.ts:258) → `livestockProductGateBlock` (`:214-255`) → `livestockSaleGate` (sale-gate.ts:236). `send_to_processing.invoke` calls `livestockSaleGate` (markets.ts:991), `processorDeliveryAcceptance` (`:1111`), `processorTransportSettlement` (`:1135`). `process_livestock.invoke` calls `livestockSaleGate` (animal-care.ts:840). Same gate, four call sites — consistent.

**Engine mutation.** Inventory removed (`:819-839`), head removed for processor pickup (`:899-910`), receivables scheduled (`processorPickupFromSale`, `livestock-processing.ts`), ledger posted once (`:911-943`). `livestockSaleGate` may post a one-time evasion fine (`:324-337`; `postEvasionFine` `:173-229`).

**Scheduler / Night caller.** `settleDueCollections` collects receivables; processor pickup settlement at Night through finance lifecycle. No Night path re-prices or re-grades a sale.

**Persisted state + invariants.** Gate results carry `certificateId`, `withdrawalTicksRemaining`, `blockedIds`, `navCents`; invariant `assertStateInvariants` checks ledger balance, lot integer quantities. `cullClassForHerd` derives from `healthPct`/`conditionScore`/`daysSinceBirth` — no caller-supplied cull class in the sale handler.

**Observation / alert.** `livestockSaleEnablingTool` maps every rejection code to `manage_livestock action:<x>` (`livestock-sale-gate.ts:65-79`); result data includes `enablingTool`, `withdrawalTicksRemaining`, `daysRemaining`, `blockedIds`. Sale result data exposes `revenueCents`, `productQualityMultiplier`, `priceCentsPerUnit`, `welfareScore`.

**Ledger / NAV settlement.** Single balanced posting (`:911-943`); `recordSaleReputation` (`:945`). Holding NAV unchanged pre-sale (`scoring.ts:387-395`). `deferredSaleClawbackCents` discounts deferred receivables (`scoring.md:11`).

**Exact source symbols.** `livestockSaleGate` `livestock-sale-gate.ts:236`; `cullClassForHerd` `livestock-cohorts.ts:1256`; `sellLivestockProduct` `registry-livestock-sales.ts:258`; `processorDeliveryAcceptance` `livestock-processing.ts:623`; `welfarePremiumMultiplier` `livestock-welfare.ts:69`. All `source-verified`.

## Gate detail

- **Exposed / Reachable / Executed / Observable / Settled:** pass — uniform gate, enabling tools, single posting.
- **Effective:** partial — health/withdrawal/quarantine downgrades are real; no maturity gate (BR-10); hardcoded grade A lets `process_livestock` bypass welfare docking (BR-03).
- **Repeatable/economical:** pass (source); runtime not re-probed.

## Findings touching this stage

BR-03 (High), BR-10 (Medium). See `findings-and-fixes.md`.
