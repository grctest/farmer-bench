# Findings and fixes — `compost`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding carries an exact fix and a positive/negative regression pair.

## F-01 — Duplicated price authority (Medium)

`AMENDMENT_PROFILES.compost.costCentsPerAcre = 4200` (soil-amendments.ts:29) and a separate catalog `compost` product at 4,200¢/acre (`catalog/data/products/soil_amendment.json`) are independent sources of the same price. `applySoilAmendment` reads only the engine constant (soil-amendments.ts:183-185); the catalog price can drift silently.
- **Fix.** Have `applySoilAmendment` resolve price from the validated catalog product (or derive the catalog JSON from `AMENDMENT_PROFILES`) so one authority wins; update `catalog/products.ts#InputProductSchema` provenance note accordingly.
- **Positive regression.** Apply compost on a known field: charged cents equals the catalog product's `base_price.amount_cents × acres`.
- **Negative regression.** Change only the catalog price; application cost must change with it (no stale engine constant).

## F-02 — Catalog SKU has no inventory-consuming application path (Medium)

`order_input` can buy the catalog `compost` SKU into `state.inventory` via `placeInputOrder`/`deliverDueInputOrders` (input-market.ts:532,976), but `applySoilAmendment` never reads inventory (soil-amendments.ts:142-240). The prompt's "purchase and inventory" stage therefore does not exist for this input.
- **Fix.** Either add an inventory-consuming compost work order that prices from the lot (`consumeFertilizerInventory`-style, crop-operations.ts:484) or remove the catalog SKU to keep one truthful purchase path.
- **Positive regression.** Order 1 acre of compost, wait for delivery, apply: lot quantity falls and no second cash debit occurs.
- **Negative regression.** Apply without inventory: must reject with a specific missing-inventory code instead of silently charging.

## F-03 — No application-window/timing gate (Medium)

`applySoilAmendment` accepts any M/A/E day and any crop; it validates only field, id, record cap, cash and duplicate stamp (soil-amendments.ts:148-188). The documented "correct window improves / out-of-window wastes" contrast is not implemented.
- **Fix.** Add a growth-stage/window check in `applySoilAmendment` with a distinct `OUT_OF_WINDOW` code and a documented efficacy haircut consumed by `amendmentUptakeFactor`.
- **Positive regression.** Apply in the published window: full 1.04 uptake.
- **Negative regression.** Apply out of window: specific code plus reduced uptake, observable via `get_amendment_status`.

## F-04 — `amendmentNitrogenCredit` duplicate helper (Low)

`soil-amendments.ts#amendmentNitrogenCredit` (372-383) is consumed only by the status tool; agronomy uses the different `crop-nutrients.ts#amendmentNitrogenCreditPerTick` (20-52). They can disagree on window end (`durationDays` vs capped `untilDay`).
- **Fix.** Make the status tool call a single canonical window function shared with `amendmentNitrogenCreditPerTick`.
- **Positive regression.** Status N-credit matches the season-integrated Night credit for the same record.
- **Negative regression.** A late-year application must not show a credit the Night path will not deliver.

## F-05 — Missing N-amortization robustness for long profiles (Low, latent)

`amendmentNitrogenCreditPerTick` ends the window at `record.untilDay` (crop-nutrients.ts:45) which is capped at 730 (soil-amendments.ts:192), while `windowTicks` uses the authored `persistenceDays`. Harmless for compost (365 d applied within-year) and biochar (N = 0) but latent for any future >365-day N-bearing profile.
- **Fix.** Use `amendmentEndOrdinal(record)` / `amendmentDurationDays(record)` for both bounds.
- **Positive regression.** Apply a 730-day N-bearing profile on day 100: integrated credit equals the published amount.
- **Negative regression.** No double-counting across the year boundary.

## F-06 — Alert enabling-tool name drift (Low)

`amendmentAlerts` publishes `enablingTool: 'apply_amendment'` (soil-amendments.ts:279,288) but the registered tool is `apply_soil_amendment` (registry/soil-amendments.ts:21).
- **Fix.** Emit `apply_soil_amendment` in both alerts.
- **Positive regression.** Alert's enablingTool resolves via `findTool`.
- **Negative regression.** No alert advertises an unregistered tool name.

## Non-findings (source-verified PASS)

Single registry entry, duplicate-name guard, closed schemas, phase gating, at-most-once ledger posting, non-destructive rejections, live Night effect, wired alerts, invariant hub. No money-mint or harness-crash path was found in the audited seam.
