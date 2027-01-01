# 03 — PPE

## Persona intent checked here

Buy the right protective stock with real cash and see it measurably reduce Night worker-injury risk, cover enough hands, and clear the specific spray/harness gates.

## Tool, schema and registration

| Public tool | Provider schema keys | Phase / domain | Handler |
|---|---|---|---|
| `buy_ppe` | `PPE`, `ppe`, `ppe_id` (alias family; `ppeId` validates) and `quantity` (plus the shared generated migration vocabulary) | M/A/E / `compliance` | `complianceToolEntries` (`tools/registry/compliance.ts:972`) → `buyPPE` (`engine/labour-compliance.ts:487`) |

The provider schema exposes both the snake `ppe_id` and the camel alias is accepted at the validation boundary (`TOOL_ARG_ALIASES` mirrors `ppeId`), so the persona's `buy_ppe ppeId=...` call validates.

## Item authority and costing

- Catalogue: `PPE_PROFILES` (`engine/labour-compliance.ts:123`): `respirator` (4,500c, 0.5), `gloves` (1,200c, 0.8), `goggles` (900c, 0.85), `hearing` (1,500c, 0.9), `applicator_respirator` (6,500c, 0.35), `cut_gloves` (2,800c, 0.6), `fall_harness` (12,000c, 1.0 — a gate item, not a hazard multiplier).
- `buyPPE` rejects an unknown `ppeId` or a non-safe-integer/`<1` quantity with `VALIDATION_ERROR`, caps distinct lines at `MAX_PPE_LINES = 12`, and refuses when cash < `costCents`.
- Units are whole numbers; a merge into an existing line is allowed at the cap (only distinct lines are bounded). Cost is `profile.costCents * quantity`; the balanced posting is `equipment` debit / `cash` credit (`postLedgerEntry`), so cash falls by the full cost and an unbounded safe-integer product is blocked by the cash check first.
- State persists under `extendedSystems.labourCompliance.ppe` and is validated by `assertLeverageState` (`engine/state/invariants-extra.ts:460`).

## Hazard factor and Night effect

`ppeHazardFactor` (`engine/labour-compliance.ts:185`) picks the **strongest line** (lowest `hazardFactor`), scales it by coverage (`usablePPEQuantity` = `min(quantity, max(1, employed))`, divided by employed head count) and returns `1 - coverage * (1 - bestFactor)`. So a single respirator on a five-hand crew yields 0.9, not 0.5 — the "one respirator does not protect a whole crew" intent.

Night settlement consumes the factor in two places:
- `rollInjury` (`engine/labor-system.ts:246`) computes `ergonomicInjuryRate(..., ppeFactor, certified)` and `safetyIncidentRate(certified, 0.0002, fatigue, ppeFactor) * heatFactor`, clamped to 0.2–1 inside `safetyIncidentRate` (`engine/safety-system.ts:6`).
- Machinery breakdown hazard (`engine/machinery-system.ts:433`) is also scaled by `ppeHazardFactor(next)`.

Specific gates also read stock:
- `sprayPPEStocked` (`labour-compliance.ts:214`) requires `applicator_respirator` with at least one usable unit; enforced at spray activation (`registry-work-order-activation.ts:591`) and contractor spray hire.
- `resolveBinEntrySafety` (`engine/bin-entry.ts:62`) accepts `fall_harness` PPE stock or a harness inventory lot as the confined-space harness gate.

## Observation and economics

- `get_safety_status` publishes `ppeStock`, `ppe` allocation and `ppeHazardFactor`; `get_labour_compliance_status` publishes the same allocation, factor and per-line allocation.
- `get_profit_levers` exposes a `buy_ppe` lever only when total stocked units are ≤ 0 (`engine/profit-opportunities.ts:411,710`); the `buy_ppe` description claims "low or empty" stock. This can hide the buying lever once any unrelated item (e.g. one glove) is in stock — agent friction only.
- The `equipment` ledger account is not included in NAV (NAV reads cash/asset schedules, `engine/scoring.ts`), so a PPE purchase reduces cash and NAV by its full cost and never recovers; this is conservative and consistent with a consumable.

## Evidence matrix

| Claim | Exact symbol | Evidence class |
|---|---|---|
| Item catalogue, costs and hazard factors | `engine/labour-compliance.ts#PPE_PROFILES` | source-verified |
| Integer quantity, line cap, cash gate | `engine/labour-compliance.ts#buyPPE` (487) | source-verified |
| Strongest-stock, coverage-scaled hazard factor | `engine/labour-compliance.ts#ppeHazardFactor` (185) | source-verified |
| Night injury roll consumes PPE factor | `engine/labor-system.ts#rollInjury` (246) | source-verified |
| Spray and confined-space gates consume specific PPE | `labour-compliance.ts#sprayPPEStocked` (214); `engine/bin-entry.ts#resolveBinEntrySafety` (62) | source-verified |
| PPE line state validated | `engine/state/invariants-extra.ts#assertLeverageState` | source-verified |
| Buying lever only when stock is zero | `engine/profit-opportunities.ts` (704–712) | source-verified |

## Stage assessment

- **Exposed / reachable**: pass.
- **Executed / effective**: pass — stock changes the persisted factor and the Night roll reads it.
- **Observable**: pass for allocation/factor; the per-worker readout heat mismatch is tracked under F-02 and injury visibility under F-03.
- **Settled**: pass — balanced `equipment`/`cash` posting, and cash cannot go negative through the purchase.
- **Runtime**: not probed.

## Post-remediation status (2026-12-31)

The Stage assessment above is the pre-remediation snapshot. The heat-readout parity (F-02) and injury/comp observability (F-03) referenced here are implemented and verified; the PPE purchase, allocation and hazard-factor paths were re-verified unchanged.

