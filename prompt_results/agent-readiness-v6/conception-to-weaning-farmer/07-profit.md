# Stage 7 - Profit

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified** for
plumbing; economic result **not established**.

## Verdict

**Partially functional.** Reproductive decisions move surviving head, growth, sale receipts, herd NAV and forced-liquidation value through live gates. Whether managed reproduction out-earns neglect cannot be shown from source, and two of the chain's edges (dystocia on unassisted births, retry determinism) are not yet trustworthy.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Effective | service/assist fees | breed/assist | vet fee | cash | - | - | - | cash | `registry-livestock-husbandry.ts:441-471, 816-867` | source-verified |
| Effective | surviving head | - | gestation + mortality | head | Night | herd | notices | head value | `livestock-breeding.ts:241-346`; `livestock-tick-helpers.ts:424` | source-verified |
| Effective | growth | - | `weightAtAgeKg` | weight | - | herd | - | sale value | `livestock-growth.ts#weightAtAgeKg` | source-verified |
| Effective | sale receipts | `sell`, `sell_product`, `send_to_processing` | gate | cash | - | lot | gate codes | cash once | `livestock-sale-gate.ts:476+` | source-verified |
| Settled | herd NAV | - | `livestockNavValueCents` | herd bucket | scoring | - | - | NAV once | `zone-observability.ts#livestockNavValueCents` | source-verified |
| Settled | forced liquidation | - | `forcedLiquidationNav` | haircut | season end | - | - | forced NAV | `scoring.ts#forcedLiquidationNav` | source-verified |
| Durable | invariants | - | `assertLivestock` | validation | every tick | head/health/reserve bounds | - | - | `invariants-livestock.ts#assertLivestock` | source-verified |
| Repeatable | second cycle | same tools | same handlers | persisted herd | next year | - | - | - | `livestock-breeding.ts:241-346` | source-verified |

## Trace

- Service fees and assist fees post to veterinary/cash; a failed AI service still spends the fee (`registry-livestock-husbandry.ts:441-471, 498-520`).
- Surviving head is the litter added at calving minus Night mortality (colostrum, thermal, feed/water, disease), and herd value scales with head and condition in the NAV bucket (`livestock-breeding.ts:328-343`; `livestock-reserves.ts:196+`; `zone-observability.ts#livestockNavValueCents`).
- Sale outlets share the gate, remove head and value once, and post cash; forced-liquidation NAV applies the published haircuts (`livestock-sale-gate.ts:476+`; `scoring.ts#forcedLiquidationNav`).
- A second cycle repeats on the same persisted herd; births across a year boundary are stamped with year/day and validated by `assertLivestock`.

## Findings

- **CW-10 (Medium, economic).** The comparison of managed versus neglected reproduction is confounded: unassisted births ignore dystocia (CW-08), a lost calf still counts as a newborn (CW-01), and same-phase retries cannot succeed (CW-03). Profitability is not established.
