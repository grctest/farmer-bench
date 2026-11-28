# Findings and fixes — `mycorrhizal_inoculant / seed_treatment`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding has an exact fix and a positive/negative regression pair.

## F-01 — Duplicated price authority (Medium)

Engine profile `AMENDMENT_PROFILES.<id>.costCentsPerAcre` and the catalog `soil_amendment.json` `base_price.amount_cents` are independent sources of the same price. `applySoilAmendment` (soil-amendments.ts:183-185) reads only the engine constant, so the catalog price can drift silently.
- **Fix.** Derive one authority from the other: have `applySoilAmendment` resolve the validated catalog product price (or generate the catalog JSON from `AMENDMENT_PROFILES`); update `catalog/products.ts#InputProductSchema` provenance note.
- **Positive regression.** Apply on a known field: charge equals catalog `base_price.amount_cents × acres` plus any published penalty.
- **Negative regression.** Change only the catalog price: the application charge must change with it, not stay at the stale engine constant.

## F-02 — Catalog SKU has no inventory-consuming application path (Medium)

`order_input` can buy the SKU into `state.inventory` via `placeInputOrder`/`deliverDueInputOrders` (input-market.ts:532,976), but `applySoilAmendment` (soil-amendments.ts:142-240) never reads inventory. The prompt's purchase→inventory→application premise does not exist for this input.
- **Fix.** Add an inventory-consuming application work order that prices from the lot (`consumeFertilizerInventory`-style) or remove the SKU so there is one truthful path.
- **Positive regression.** Order 1 acre, wait for delivery, apply: lot quantity falls and no second cash debit occurs.
- **Negative regression.** Apply with no lot: specific missing-inventory code, not a silent cash charge.

## F-03 — No application-window/timing gate (Medium)

`applySoilAmendment` (soil-amendments.ts:148-188) validates only field, product id, record cap, cash, duplicate stamp and stacking; it accepts any M/A/E day and any crop. The documented correct-window-improves / out-of-window-wastes contrast is not implemented beyond stacking/expiry.
- **Fix.** Add a growth-stage/window check in `applySoilAmendment` with a distinct `OUT_OF_WINDOW` code and an efficacy haircut consumed by `amendmentUptakeFactor` / `amendmentWaterFactor`.
- **Positive regression.** Apply in the published window: full uptake multiplier.
- **Negative regression.** Apply out of window: distinct code plus reduced, observable effect via `get_amendment_status`.

## F-04 — Alert enabling-tool name drift (Low)

`amendmentAlerts` emits `enablingTool: 'apply_amendment'` (soil-amendments.ts:279,288) but the registered tool is `apply_soil_amendment` (registry/soil-amendments.ts:21). `findTool(alert.enablingTool)` fails.
- **Fix.** Emit the registered name `apply_soil_amendment` in both alert branches.
- **Positive regression.** Every amendment alert's `enablingTool` resolves via `findTool`.
- **Negative regression.** No alert advertises an unregistered tool name.

## F-05 — Stacking cap not published in status (Low)

`MAX_AMENDMENT_UPTAKE_FACTOR = 1.2` (soil-amendments.ts:71) caps combined uptake; stacking both biologicals (1.12 × 1.05 = 1.176) with any third amendment silently flattens at 1.2.
- **Fix.** Publish the pre-cap and post-cap factors in `get_amendment_status` so the agent sees the binding constraint.
- **Positive regression.** Status reports both raw and capped factors for a stacked field.
- **Negative regression.** No agent can infer an uncapped multiplicative benefit beyond 1.2.

## Resolved / now-fixed (verified this re-run)

**Confirmed live (source-verified pass):** `recordPrepaidAmendment` (soil-amendments.ts:303-339) lets a treated seed lot carry its biological into planting without a second charge, and shares the same `durationDays` window logic. No stale finding newly resolved in this re-run; open findings are indexed in `findings-and-fixes.md`.

## Non-findings (source-verified PASS)

Single registry entry, duplicate-name guard, closed schemas, phase gating, at-most-once ledger posting, non-destructive rejections, live Night effect, wired alerts, invariant hub. No money-mint or harness-crash path was found in the audited seam.
