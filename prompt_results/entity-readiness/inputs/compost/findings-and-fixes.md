# Findings and fixes — `compost`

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

## F-04 — Duplicate N-credit helper (Low)

`soil-amendments.ts#amendmentNitrogenCredit` (372-383) is consumed only by the status tool (registry/soil-amendments.ts:71); agronomy uses the different `crop-nutrients.ts#amendmentNitrogenCreditPerTick` (38-54). They can disagree on window end (`durationDays` vs capped `untilDay`).
- **Fix.** Make the status tool call one canonical window function shared with `amendmentNitrogenCreditPerTick`.
- **Positive regression.** Status N credit matches the season-integrated Night credit for the same record.
- **Negative regression.** A late-year application must not show a credit the Night path will not deliver.

## F-05 — N-amortization window uses capped `untilDay` (Low, latent)

`crop-nutrients.ts#amendmentNitrogenCreditPerTick` (line 48) ends at `record.appliedYearIndex*365 + record.untilDay`; `untilDay` is capped at 730 by the persisted invariant, while `windowTicks` uses the authored `persistenceDays`. Harmless for within-year N profiles and zero-N biochar, latent for any future long-duration N-bearing profile.
- **Fix.** Use `amendmentEndOrdinal(record)` / `amendmentDurationDays(record)` for both bounds.
- **Positive regression.** A 730-day N-bearing profile applied on day 100 delivers its full published credit.
- **Negative regression.** No credit leaks past the authored end or double-counts across the year boundary.

## F-06 — Alert enabling-tool name drift (Low)

`amendmentAlerts` emits `enablingTool: 'apply_amendment'` (soil-amendments.ts:279,288) but the registered tool is `apply_soil_amendment` (registry/soil-amendments.ts:21). `findTool(alert.enablingTool)` fails.
- **Fix.** Emit the registered name `apply_soil_amendment` in both alert branches.
- **Positive regression.** Every amendment alert's `enablingTool` resolves via `findTool`.
- **Negative regression.** No alert advertises an unregistered tool name.

## Resolved / now-fixed (verified this re-run)

**Confirmed already fixed (source-verified pass):** the long-duration expiry work is present — `durationDays`, `untilYearIndex`, `amendmentDurationDays` and `amendmentEndOrdinal` (soil-amendments.ts:94-130) keep a 730-day record from shrinking to the 730-capped `untilDay` stamp. No stale finding was newly resolved in this re-run; the findings indexed in `findings-and-fixes.md` remain open in current source.

## Non-findings (source-verified PASS)

Single registry entry, duplicate-name guard, closed schemas, phase gating, at-most-once ledger posting, non-destructive rejections, live Night effect, wired alerts, invariant hub. No money-mint or harness-crash path was found in the audited seam.
