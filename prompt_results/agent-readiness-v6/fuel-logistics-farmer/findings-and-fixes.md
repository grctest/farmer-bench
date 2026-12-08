# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## F-82-1 (High) — `refuel` bypasses supply rationing that `order_input` enforces

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery-logistics.ts#refuel` (yard branch `orderYardFuel`, lines 1247-1300; pump branch 863-937), versus `src/farmbench/engine/input-market.ts#placeInputOrder` (rationing at line 734) and `src/farmbench/tools/registry/market-input-quote.ts:152`.
- **Why:** `rationedSupplyQuantity` (`supply-shocks.ts:201`) is applied on the `order_input` purchase path and its quote, but no fuel path in `machinery-logistics.ts` calls it (`grep rationedSupplyQuantity` finds only `market-input-quote.ts`, `input-market.ts`, `supply-shocks.ts`). During a fuel shortage an agent can therefore buy unlimited diesel through `refuel` (yard or pump) while the same litres are rationed through `order_input`, defeating the shock. This is an economic exploit, not just a display gap.
- **Exact fix:** route `refuel`'s yard and pump quantities through the same `rationedSupplyQuantity` cap used by `placeInputOrder`, returning the unfulfilled remainder in the result with a `RATIONED` code; keep one quote/multiplier source (`dieselQuoteCentsPerL`).
- **Positive regression:** activate a fuel supply shock that rations to N litres; assert `refuel` delivers at most N and charges only for delivered litres, matching `order_input`.
- **Negative regression:** without a shock, `refuel` delivers the full requested litres and the bulk tier still applies.
- Re-verified: `refuel` handler `machinery-logistics.ts:764`, pump branch `:863-937`, yard fill `:938-1082`, `orderYardFuel` `:1247-1318`; `rationedSupplyQuantity` still has no fuel-path caller (only `input-market.ts:734`, `market-input-quote.ts:152`, `supply-shocks.ts:201/455`) (source-verified). Nuance: pre-existing `fuel_delivery` items are rationed when a shock *starts* by `revalidateSupplyShockExposure` (`supply-shocks.ts:391-405,455`), but orders placed during an ongoing shock and the pump branch are not rationed.

## F-82-2 (Medium -> Low) — `refuel` pump branch maintains a second cash authority

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery-logistics.ts#refuel` (lines 876-915).
- **Why:** the pump branch posts a balanced ledger entry and then writes `cashCents: state.finance.cashCents - costCents` instead of reading the ledger's cash balance. Every other money path derives cash from the journal (`accountBalanceCents`), so any pre-existing drift between `finance.cashCents` and the ledger is preserved or amplified, and a replay/rollback can double-subtract.
- **Exact fix:** set `cashCents: accountBalanceCents(ledger, 'cash')` after posting, as `fileLabourFiling`/`buyPPE`/`create_lease` do.
- **Positive regression:** seed a `finance.cashCents` that differs from the ledger; pump refuel must leave `finance.cashCents` equal to the ledger cash, not ledger − cost from the stale field.
- **Negative regression:** with consistent state, a pump refuel still debits exactly `fill × (quote + premium)`.
- Corrected (re-graded Medium -> Low): the scope is wider and the impact narrower than stated. The same `state.finance.cashCents - costCents` write also exists in `scheduleFuelDelivery` (`machinery-logistics.ts:1216`), and 12 other registry sites use the pattern (e.g. `labor.ts:689`, `labor-payroll.ts:204`, `storage.ts:1042`, `water.ts:405`), so "every other money path derives cash from the journal" is not accurate. Conversely, drift cannot persist: `assertSummaryInvariants` (`invariants.ts:210`, every tick via `tick.ts:110`) and `assertLedger` (`invariants.ts:1131`) require ledger cash === `finance.cashCents`, and the dispatcher rejects any tool call whose next state violates invariants (`dispatcher.ts:1518-1534`). This is a consistency/style defect (prefer `accountBalanceCents(ledger,'cash')`), not an economic-integrity defect.

## F-82-3 (Medium, scope corrected) — Delivered fuel price floors the live quote at the legacy constant

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` (line 52), consumed by `deliveredFuelPriceCentsPerL` (`machinery.ts:1276`) and yard orders (`machinery-logistics.ts:960, 1288`).
- **Why:** `Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)` means a catalog/macro/shock quote below 120 c/L is ignored for delivery and for burn cost. The comment intends a fallback for standalone callers, but the max turns it into a floor for every caller that passes a real quote, so cheap fuel can never be cheaper than the constant. That breaks the persona's core "lowest price" optimization and decouples delivery/burn from `dieselQuoteCentsPerL`.
- **Exact fix:** use `dieselCentsPerL` when provided and finite/non-negative, falling back to `DIESEL_PRICE_CENTS_PER_L` only when it is absent; delete the `Math.max`.
- **Positive regression:** pass a quote of 100 c/L; delivered price must be `< (120 + delivery fee)` and equal the 100-based calculation.
- **Negative regression:** with no quote argument the legacy 120 c/L basis is unchanged.
- Corrected: the floor is real in `fuelDeliveryCostCents` (`fuel-pricing.ts:52`) and hits every yard-delivery caller (`machinery-logistics.ts:960,1288`; `storage.ts:391`; `infrastructure.ts:730`; `power-system.ts:356`; `automation-effects.ts:498`), but it does **not** reach burn cost: `deliveredFuelPriceCentsPerL` (`machinery.ts:1276-1287`) computes `(quote + fee) × (1 − tier)` directly and never calls `fuelDeliveryCostCents`, and `postWorkOrderCosts`/`fuelConsumptionPosting` use it (`scheduler/index.ts:1953`, `machinery.ts:1263`). So "ignored for delivery and for burn cost" is only half right. Additional symptom: `scheduleFuelDelivery` computes `grossCents` from the live quote but `costCents` from the floored helper, so with a quote below 120 c/L the reported `discountCents` is negative (`machinery-logistics.ts:1186-1188,1241`).

## F-82-4 (Low) — Current implementation-map documents cited by the prompt are absent

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Why:** named as the current map but absent from this checkout; prior status is historical only.
- **Exact fix:** restore them or update the prompt list.
- **Positive regression:** `lat locate "remediation state"` resolves.
- **Negative regression:** a missing doc is not evidence of currency.
- Re-verified: a `lat.md/*.md` listing still shows no `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` or `navigation.md` in this checkout (source-verified, filesystem).

## New findings (enhancement pass)

## NEW-01 (Low) — `refuel` yard delivery silently drops the requested winter grade

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (`:785-808`), `#orderYardFuel` (`:1247-1318`), `src/farmbench/engine/machinery-system.ts#deliverDueFuel` (`:1128-1143`).
- **Why:** `grade` is validated to `summer|winter` (`:785-792`) but the no-machine branch returns `orderYardFuel(state, litres, dieselCentsPerL)` without passing it (`:806-808`); the result even reports `grade: 'summer'` (`:1312`) and `deliverDueFuel` mints the diesel lot with no `fuelGrade`, so a winter request always yields summer diesel with no `ignoredArgs` or error.
- **Exact fix:** thread `grade` into the scheduled fuel-delivery item and the delivered lot (`fuelGrade`), or reject `grade: 'winter'` on the yard path with `VALIDATION_ERROR`/`ignoredArgs` instead of silently downgrading.
- **Positive regression:** `refuel {litres: 500, grade: 'winter'}` with no `machineId` creates a delivery whose lot carries `fuelGrade: 'winter'`.
- **Negative regression:** the default summer order still mints a summer lot and the 500/1,000 L tiers are unchanged.

## Enhancement pass summary

| ID | Original | Disposition | Fix assessment | Current evidence |
|---|---|---|---|---|
| F-82-1 | High | Confirmed | Valid as written | `machinery-logistics.ts:764,863-937,1247-1318`; no rationing caller |
| F-82-2 | Medium | Corrected (Medium -> Low) | Valid as written | `machinery-logistics.ts:914,1216`; guarded by `invariants.ts:210,1131` |
| F-82-3 | Medium | Corrected (scope) | Valid as written | `fuel-pricing.ts:52`; burn uses `machinery.ts:1276-1287` |
| F-82-4 | Low | Confirmed | Valid (restore docs or update prompt) | the four cited `lat.md` docs are absent |
| NEW-01 | - | New (Low) | - | `machinery-logistics.ts:806-808,1312`; `machinery-system.ts:1132-1141` |

- Counts: confirmed 2, corrected 2, invalidated 0, superseded 0, needs-runtime 0, new 1.
- Tally after enhancement: Critical 0, High 1, Medium 1, Low 3.
