# Seed-supply and refuge farmer — agent readiness audit (v6)

**Persona:** seed buyer. Edge is supply security: early orders with deposits, refuge compliance, buffer stock inside caps, rerouting around shocks and strikes.
**Assigned prompt:** `prompts/scenario-prompts/64-seed-supply-refuge-farmer.md`

**Verdict: Partially functional.**
- Technical support: the order/cancel/deliver/stewardship loop is wired end-to-end, but the refuge gate that defines this persona can never activate because no specialty programme document carries a refuge record.
- Economic result: **not established**. Source-only audit; no authorized fixed-seed dispatcher probe, so persona profitability is unproven.

## Audit basis

- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening scenario, 365-day (1,460-tick) horizon. No live run or dispatcher probe was executed (no operator authorization), so nothing below is `runtime-probed`.
- Docs consumed: all non-test Markdown directly under `lat.md/` (web-client/operator-dashboard treated as out of scope frontend), root `README.md`, `CHANGELOG.md`.
- Source traced from `TOOL_REGISTRY` → `inputsToolEntries` / `marketsToolEntries` → `placeInputOrder` / `cancelInputOrder` / `deliverDueInputOrders` → `refugeOrderGate` / `seedOrderRefugeCheck` → `stewardshipAudit` / `postStewardshipFine` → observation, ledger and invariants.
- Evidence classes: every claim is **source-verified** unless labelled **committed-artifact** or **historical**. No claim is **runtime-probed**.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Ordering | fully functional | [stage-2-ordering.md](stage-2-ordering.md) |
| 3 | Refuge | not functional | [stage-3-refuge.md](stage-3-refuge.md) |
| 4 | Shocks | partially functional | [stage-4-shocks.md](stage-4-shocks.md) |
| 5 | Caps | fully functional | [stage-5-caps.md](stage-5-caps.md) |
| 6 | Stewardship | partially functional | [stage-6-stewardship.md](stage-6-stewardship.md) |
| 7 | Profit | not verifiable (economic) | [stage-7-profit.md](stage-7-profit.md) |

## Findings (ranked; full detail in [findings-and-fixes.md](findings-and-fixes.md))

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| SB-1 (M-64-2) | High (prior audit: Medium) | Refuge gate is permanently dormant: no `SPECIALTY_PROGRAMME_TERMS.documents` list contains a refuge record, so `refugeRequirementForSeedProduct` always returns `undefined` and both the order-time and planting-side gates are unreachable | `src/farmbench/engine/input-market.ts#refugeRequirementForSeedProduct`, `#refugeOrderGate` |
| SB-2 (M-64-3) | Medium | Planting-side refuge check exists but is unreachable for the same reason; a strict `refugePolicy` alone cannot force a check because `seedOrderRefugeCheck` re-enters the same dormant requirement path | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` |
| SB-3 | Low | `supplierOrderFill` has no live caller; `placeInputOrder` fills through `inputAvailability` instead, so the two stock-out formulas (reputation vs stock/availability) can diverge | `src/farmbench/engine/input-market.ts#supplierOrderFill`, `#placeInputOrder` |
| SB-4 (IB-04/F-03) | Low | The energy leg of macro coupling is inert: `macroCouplingReadout` always reports `energyMovePct: 0` and no caller supplies a non-zero energy move | `src/farmbench/engine/input-market.ts#macroCouplingReadout`, `#macroAdjustedUnitPriceCents` |
| SB-5 | Low | `input_delivery` is absent from `PAYABLE_SCHEDULED_KINDS`; defensible because the order is prepaid, but it means the payable wall cannot show the committed cash (only `inputOrdersInTransitCents` does) | `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` |

Resolved since the dated audit (re-verified in current source): M-64-1 (supply-shock system is created under `realism_v1` or a positive `runConfig.shockFrequencyMultiplier`), SS-01 (seed inventory consumed once at work-order binding), SS-04 (`supplierOrderFill` is engine-derived where used). See [verification.md](verification.md) for evidence classes and limits.
