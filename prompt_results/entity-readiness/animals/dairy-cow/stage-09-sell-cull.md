# Stage 9 — When to sell or cull, and price by grade

## Scope

Sell milk at the earned grade/component price; cull at the right point in the
2,190-day lifespan or on chronic mastitis/low yield/failed screen; every outlet
must enforce the sale gate; grades/prices cannot be overridden; transport
welfare applies to hauling.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Cull classification | `livestock-cohorts.ts#cullClassForHerd` dairy branch: `agedOut` (≥2,190 d), `highScc` (≥350k), `chronicMastitis` (≥3), `lowYield` (<15 kg/d), `openTooLong` (>120 d), condition ≤2, health <70 → `dairy_cow`, else `prime`; returns `monthsLate` and reason | source-verified |
| Cull tool | `tools/registry/animal-care.ts#cull_livestock`: `liveHeadSaleGateBlock` first; advisory class not a blocker; `defaultCullPriceCentsPerHead` (600 kg × 233 ¢/kg × condition factor); caller price args echoed as ignored; `transportWelfare` (standard, 4 h) applied to payout; records sale movement + genetics cull records | source-verified |
| Sale gate | `livestock-sale-gate.ts#livestockSaleGate`: clinical sickness, working-animal, standstill, quarantine, material-vector, control zone, withdrawal, deadstock, movement cert, maturity; returns code + enabling tool | source-verified |
| All outlets | `livestockSaleGate` called from `sellLivestockProduct`, `cull_livestock`, `process_livestock`, auction/`markets.ts`, and depth readouts; `milkOutletBlock` unifies processor and alternate milk outlets | source-verified |
| Milk grade enforcement | Milk settlement uses the lot's persisted multiplier/grade; `MILK_OUTLET_OVERRIDE_KEYS` and `ignoredCallerArgs` echo caller grade/premium/price and never apply them | source-verified |
| Product prices | `beef-calf` 150,000 ¢/head and `cull-cow` 140,000 ¢/head are distinct catalog livestock products; `cullLivestock` and `process_livestock` mint/payout separately from milk | source-verified |
| Transport welfare | `transportWelfare` applied in `cull_livestock`, `process_livestock`, `registry-livestock-depth`, and markets auction; shrink/mortality/payout/welfare violation | source-verified |
| Dead / withdrawn | dead stock → `DEADSTOCK_NOT_SALEABLE`; clinical sick → `CLINICAL_SICK`; quarantine/HPAI → `QUARANTINE_BLOCK`; withdrawal → `WITHDRAWAL_BLOCKED` | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed / schema | pass — `sell_product`, `cull_livestock`, `process_livestock`, auction | source-verified |
| Reachable | pass — cash/head and enabling tools; gate codes actionable | source-verified |
| Executed | wired — sale/cull handler removes head, posts ledger, records movement | source-verified |
| Effective | partial — cull/gate/price work; SCC and warm-tank collection defects still reduce realised milk (F-01/F-03) | source-verified |
| Observable / recoverable | pass — specific rejection codes + enabling tools; cull advisory | source-verified |
| Settled / durable | pass — sale proceeds, book-value offset, movement persisted | source-verified |
| Repeatable / economical | not probed | — |

## Findings

- **F-03 (High):** milk SCC gate at sale (750k) is unreachable for collected
  lots because collect dumps at 400k.
- **F-04 (Medium):** withdrawal bands used in the cull gate are fixed ticks, not
  the calibrated band; medicated-feed rule absent.
- Note: culling a `prime` dairy cow is allowed (advisory only), which matches the
  documented "never blocks a lawful cull" intent; too-early cull is an agent
  choice, not a hidden gate.

**Stage outcome:** source-verified as implemented; milk-gate defects open.
