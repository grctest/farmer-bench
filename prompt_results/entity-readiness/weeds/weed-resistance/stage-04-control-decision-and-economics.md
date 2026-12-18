# Stage 4 — Control decision and economics

**Result: partially functional.** E/R/X/F/O gates pass; economics are
source-derived and charged through a real work order, but the published
herbicide rung of the ladder is advisory-only as a *cash* number (WR-04).
No runtime economics were probed.

`weedToolDecision` picks a legal, stage-appropriate mechanical tool from
state; `WEED_TOOL_ECONOMICS` publishes weeder 800 / hoe 1,400 / herbicide
2,800 cents per acre with 0.4 / 0.6 / 0.1 labour hours. Completed mechanical
passes are charged the published 800/1,400 through the ledger; chemical passes
are charged from the resolved weed-treatment profile plus the product
inventory value, not from the 2,800 ladder number.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Stage-appropriate tool decision | `application-constraints.ts#weedToolDecision` (912–967) — herbicide always allowed; weeder small; hoe medium row-crop; weeder medium 0.55 efficacy; large weeds refuse mechanical | source-verified |
| Published ladder economics | `#WEED_TOOL_ECONOMICS` (1600–1610): 800 / 1,400 / 2,800 cents/ac; 0.4 / 0.6 / 0.1 h | source-verified |
| Catalog-shaped, validated row | `#WEED_LADDER_CATALOG_ROW`, `#weedEconomicsFromCatalogRow` (1651–1681) | source-verified |
| Cost-ordered advisory publication | `#weedLadderCostOrdering` (1710–1718) → `field-work.ts:996–1009` | source-verified |
| Charge helper | `#weedPassChargeCents` (1696–1707) → `agronomy.ts:825` | source-verified |
| Decision applied at completion | `crop-operations.ts:1676–1679` (`weedToolForOrder` + `weedStageFromSeedbank` + `weedToolDecision`) | source-verified |
| Real work order + ledger posting | `scheduler.ts#start_work_order` → `activate_work_order`; `agronomy.ts#weedCompletionCharges` (776–842) → `agronomy-charges.ts#settleAgronomyCharges` (one `crop_protection`/`cash` pair) | source-verified |
| Idempotent charge | `agronomy.ts#weedChargeOrderTag` / `#ledgerRecordsWeedOrder` / `#withWeedOrderTags` (740–769); dedupe at `:789` | source-verified |
| Herbicide cost mismatch | chemical weed/spray charged `pests.ts#pestTreatmentChargeCents(profile, acres)` — `waterhemp = 1,800¢/ac` (`pests.ts:485`) — not 2,800 | source-verified |
| Labour hours | published per-tool hours are advisory; no separate labour-hours debit is posted from `WEED_TOOL_ECONOMICS` | source-verified |

## Complete trace

- **Public tool/action + schema:** `start_work_order` (`scheduler`,
  `M/A/E`, `operation: 'weed'`, `tool|implement_id`, `fieldId`, `acres`,
  `machineId`, `operatorId`) creates a proposal; `activate_work_order`
  binds owned machine and available operator; `spray_field`
  (`registry-work-orders.ts:2273`) creates the chemical path with
  `effectData.kind: 'spray_field'` and a catalog product id and rate.
  Provider schemas are generated/closed via `registry.ts`.
- **Registration / availability:** `TOOL_REGISTRY` single entries;
  `availableToolsForState` applies phase/domain gates.
- **Handler:** `registry-work-orders.ts#resolveOperationSeams` (726–818)
  validates a caller `tool` string against **owned** machines/equipment
  (`:737–789`) so a caller cannot invent an implement;
  `createOperationWorkOrder` builds the order. `crop-operations.ts:1676–1679`
  resolves `tool` from `weedToolForOrder(state, order)` (fleet-bound implement)
  and `stage` from `weedStageFromSeedbank(field.weedSeedbank)` and asks
  `weedToolDecision`.
- **Engine mutation:** allowed pass reduces
  `field.weedSeedbank` via `mechanicalSeedbankAfter(field.weedSeedbank,
  decision.efficacy * timing.efficacyFactor * efficacyShare, false)`
  (`crop-operations.ts:1814+`); disallowed pass banks seed and books
  `sprayDamage` (`:1795–1813`).
- **Scheduler / Night caller:** `scheduler/index.ts#runScheduler` completes the
  bound order; the nightly agronomy pass calls `weedCompletionCharges`
  (`agronomy.ts:2213`) and `settleAgronomyCharges`.
- **Persisted state / invariants:** `field.weedSeedbank` bounded by
  `assertFieldChemicalState`; `weedResistance` stamp bounded/ordered;
  ledger tag `weed-pass-order:<orderId>` prevents double charge.
- **Observation / alert:** `scout_field` publishes the cost-ordered ladder and
  its source (`catalog` vs `constants`) plus an explicit note that scouting
  charges no weed tool cost (`field-work.ts:996–1009`).
- **Ledger / NAV settlement:** `crop_protection` debit / `cash` credit of
  `weedPassChargeCents` for mechanical passes; chemical spray debits the
  product inventory lot in `applySprayWorkOrderCore` (`:910–942`) plus a
  `pestTreatmentChargeCents` treatment charge when a weed profile resolves.

## Finding

**WR-04 (Low)** — the published herbicide rung (2,800¢/ac) is advisory-only as
a cash number. On `corn`/`corn_early`/`soybean` a chemical weed/spray pass is
priced from the `waterhemp` profile at 1,800¢/ac plus inventory product value;
on crops with no weed profile the extra treatment charge is skipped entirely.
The agent-visible ladder therefore does not equal the cash cost of the
chemical rung. See `findings-and-fixes.md`.

## Resolved since prior audit (do not re-report)

- The previously missing charge helpers now exist and have live callers:
  `weedPassChargeCents` (`agronomy.ts:825`), `pestTreatmentChargeCents`
  (`agronomy.ts:826,835`), and the `weed-pass-order:` idempotency tag
  (`agronomy.ts:740–769`). The ladder is catalog-validated and state-derived;
  the caller's `tool` string is checked against owned implements.
