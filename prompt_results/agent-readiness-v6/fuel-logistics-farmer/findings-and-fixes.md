# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## F-82-1 (High) — `refuel` bypasses supply rationing that `order_input` enforces

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery-logistics.ts#refuel` (yard branch `orderYardFuel`, lines 1247-1300; pump branch 863-937), versus `src/farmbench/engine/input-market.ts#placeInputOrder` (rationing at line 734) and `src/farmbench/tools/registry/market-input-quote.ts:152`.
- **Why:** `rationedSupplyQuantity` (`supply-shocks.ts:201`) is applied on the `order_input` purchase path and its quote, but no fuel path in `machinery-logistics.ts` calls it (`grep rationedSupplyQuantity` finds only `market-input-quote.ts`, `input-market.ts`, `supply-shocks.ts`). During a fuel shortage an agent can therefore buy unlimited diesel through `refuel` (yard or pump) while the same litres are rationed through `order_input`, defeating the shock. This is an economic exploit, not just a display gap.
- **Exact fix:** route `refuel`'s yard and pump quantities through the same `rationedSupplyQuantity` cap used by `placeInputOrder`, returning the unfulfilled remainder in the result with a `RATIONED` code; keep one quote/multiplier source (`dieselQuoteCentsPerL`).
- **Positive regression:** activate a fuel supply shock that rations to N litres; assert `refuel` delivers at most N and charges only for delivered litres, matching `order_input`.
- **Negative regression:** without a shock, `refuel` delivers the full requested litres and the bulk tier still applies.

## F-82-2 (Medium) — `refuel` pump branch maintains a second cash authority

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery-logistics.ts#refuel` (lines 876-915).
- **Why:** the pump branch posts a balanced ledger entry and then writes `cashCents: state.finance.cashCents - costCents` instead of reading the ledger's cash balance. Every other money path derives cash from the journal (`accountBalanceCents`), so any pre-existing drift between `finance.cashCents` and the ledger is preserved or amplified, and a replay/rollback can double-subtract.
- **Exact fix:** set `cashCents: accountBalanceCents(ledger, 'cash')` after posting, as `fileLabourFiling`/`buyPPE`/`create_lease` do.
- **Positive regression:** seed a `finance.cashCents` that differs from the ledger; pump refuel must leave `finance.cashCents` equal to the ledger cash, not ledger − cost from the stale field.
- **Negative regression:** with consistent state, a pump refuel still debits exactly `fill × (quote + premium)`.

## F-82-3 (Medium) — Delivered fuel price floors the live quote at the legacy constant

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` (line 52), consumed by `deliveredFuelPriceCentsPerL` (`machinery.ts:1276`) and yard orders (`machinery-logistics.ts:960, 1288`).
- **Why:** `Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)` means a catalog/macro/shock quote below 120 c/L is ignored for delivery and for burn cost. The comment intends a fallback for standalone callers, but the max turns it into a floor for every caller that passes a real quote, so cheap fuel can never be cheaper than the constant. That breaks the persona's core "lowest price" optimization and decouples delivery/burn from `dieselQuoteCentsPerL`.
- **Exact fix:** use `dieselCentsPerL` when provided and finite/non-negative, falling back to `DIESEL_PRICE_CENTS_PER_L` only when it is absent; delete the `Math.max`.
- **Positive regression:** pass a quote of 100 c/L; delivered price must be `< (120 + delivery fee)` and equal the 100-based calculation.
- **Negative regression:** with no quote argument the legacy 120 c/L basis is unchanged.

## F-82-4 (Low) — Current implementation-map documents cited by the prompt are absent

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Why:** named as the current map but absent from this checkout; prior status is historical only.
- **Exact fix:** restore them or update the prompt list.
- **Positive regression:** `lat locate "remediation state"` resolves.
- **Negative regression:** a missing doc is not evidence of currency.
