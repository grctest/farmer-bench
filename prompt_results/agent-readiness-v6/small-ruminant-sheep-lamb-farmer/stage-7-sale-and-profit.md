# Stage 7 — Sale and profit

Stage verdict: **Not verifiable (source supports outlets)**.

## Scope

`sell_product wool/lamb`, `process_livestock`, live `sell`/`auction`/`processor_delivery`, `send_to_processing`; sale gates, caller-price rejection, units, receivables, NAV.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `sell_product wool/lamb`, `process_livestock`, live `sell`/`auction`/`processor_delivery`, `send_to_processing`; sale gates, caller-price rejection, units, receivables, NAV. | source-verified |
| Reachable | `sell_product` (markets.ts:654 / registry-livestock-sales.ts#sellLivestockProduct), `process_livestock` (animal-care.ts:1013), `send_to_processing` (markets.ts:1057). | source-verified |
| Executed | Registered once; livestock domain gate; crop products redirect with unit-aware hints. | source-verified |
| Effective | `speciesForLivestockProduct` maps wool/lamb→sheep; `livestockSaleGate` enforces standstill/quarantine/withdrawal/certificate across live, auction, product and processor outlets. | source-verified |
| Observable/recoverable | Movement-certificate, withdrawal and hold blockers surface specific codes with enabling tools. | source-verified |
| Settled/durable | Cash/receivable, inventory and NAV post once; caller price keys are echoed as ignored. | source-verified |
| Repeatable/economical | Shear, mint lamb/wool lots and settle both through `sell_product`; assert one cash posting and NAV inclusion. / Sell under standstill or withdrawal; assert a `livestockSaleGate` rejection, unchanged cash and intact inventory. | source-verified |

## Complete trace

- **Public tool / action and schema:** `sell_product wool/lamb`, `process_livestock`, live `sell`/`auction`/`processor_delivery`, `send_to_processing`; sale gates, caller-price rejection, units, receivables, NAV.
- **Registration and availability predicate:** `sell_product` (markets.ts:654 / registry-livestock-sales.ts#sellLivestockProduct), `process_livestock` (animal-care.ts:1013), `send_to_processing` (markets.ts:1057).
- **Handler:** Registered once; livestock domain gate; crop products redirect with unit-aware hints.
- **Engine mutation:** `speciesForLivestockProduct` maps wool/lamb→sheep; `livestockSaleGate` enforces standstill/quarantine/withdrawal/certificate across live, auction, product and processor outlets.
- **Scheduler / Night caller:** Processor receivable settles on pickup day through the market Night system.
- **Persisted state and invariants:** Inventory lots are integer quantities; `assertLivestock` and state invariants hold at commit.
- **Observation / alert:** Movement-certificate, withdrawal and hold blockers surface specific codes with enabling tools.
- **Ledger / NAV / settlement:** Cash/receivable, inventory and NAV post once; caller price keys are echoed as ignored.

Exact source symbols: src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct; src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct; src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate; src/farmbench/engine/scoring.ts#scoreFarmRun.

## Positive path

Shear, mint lamb/wool lots and settle both through `sell_product`; assert one cash posting and NAV inclusion.

## Negative / guard path

Sell under standstill or withdrawal; assert a `livestockSaleGate` rejection, unchanged cash and intact inventory.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
