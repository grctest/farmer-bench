# Findings and fixes — `compost`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding was re-checked against current source on this re-run and has an exact fix and a positive/negative regression pair.

## F-01 — Duplicated price authority (Medium)

Engine `AMENDMENT_PROFILES.compost.costCentsPerAcre = 4200` (engine/soil-amendments.ts:29) and catalog `soil_amendment.json` `base_price.amount_cents = 4200` are independent copies. `applySoilAmendment` (:183-185) reads only the engine constant, so the validated catalog price can drift silently. **Evidence: source-verified.**
- **Fix.** Make `applySoilAmendment` resolve the validated catalog product price (pass catalog context), or generate the catalog JSON from `AMENDMENT_PROFILES`; update `catalog/products.ts#InputProductSchema` provenance note.
- **Positive regression.** Apply on a 1-acre field: charge equals catalog `base_price` plus any published penalty.
- **Negative regression.** Change only the catalog price: the charge must follow it, not the stale engine constant.

## F-02 — Catalog SKU has no inventory-consuming application path (Medium)

`order_input` can buy the SKU into `state.inventory` (`placeInputOrder`, `deliverDueInputOrders`, engine/input-market.ts:534,985), but `applySoilAmendment` (soil-amendments.ts:142-240) never reads inventory. The purchase→inventory→application premise in the prompt is not implemented. **Evidence: source-verified.**
- **Fix.** Add an inventory-consuming application work order that prices from the lot (`consumeFertilizerInventory`-style), or remove the catalog SKU so a single truthful cash path remains.
- **Positive regression.** Order one acre, take delivery, apply: lot quantity falls with no second cash debit.
- **Negative regression.** Apply with no lot: specific missing-inventory code, not a silent cash charge.

## F-03 — No application-window/timing gate (Medium)

`applySoilAmendment` (:148-188) validates field, product id, record cap, cash, duplicate stamp and stacking only; it accepts any M/A/E day and any crop, and has no rate argument. The documented correct-window-improves / out-of-window-wastes contrast does not exist beyond stacking and expiry. **Evidence: source-verified.**
- **Fix.** Add a growth-stage/window check in `applySoilAmendment` with a distinct `OUT_OF_WINDOW` code and an efficacy haircut consumed by `amendmentUptakeFactor`/`amendmentWaterFactor`.
- **Positive regression.** Apply in the published window: full uptake multiplier.
- **Negative regression.** Apply out of window: distinct code and reduced observable effect via `get_amendment_status`.

## F-04 — Duplicate N-credit helper (Low)

`soil-amendments.ts#amendmentNitrogenCredit` (:372-383) is consumed only by `get_amendment_status` (registry/soil-amendments.ts:55), while Night agronomy uses `crop-nutrients.ts#amendmentNitrogenCreditPerTick` (:38-54). They can disagree on window end (`durationDays` vs capped `untilDay`). **Evidence: source-verified.**
- **Fix.** Have the status tool call one canonical window function shared with `amendmentNitrogenCreditPerTick`.
- **Positive regression.** Status N credit equals the season-integrated Night credit for the same record.
- **Negative regression.** A late-year application does not display a credit the Night path will not deliver.

## F-05 — N-amortization window uses capped `untilDay` (Low, latent for compost)

`crop-nutrients.ts#amendmentNitrogenCreditPerTick` line 48 ends at `appliedYearIndex*365 + record.untilDay`; `untilDay` is capped at 730 while `windowTicks` uses the authored `persistenceDays`. For a 365-day, 18 kg/ha compost applied within a year the two coincide, so this is latent here; it matters for a long-duration N-bearing profile. **Evidence: source-verified.**
- **Fix.** Use `amendmentEndOrdinal(record)` / `amendmentDurationDays(record)` for both bounds.
- **Positive regression.** A 730-day N-bearing profile applied on day 100 delivers its full published credit.
- **Negative regression.** No credit leaks past the authored end or double-counts across a year boundary.

## F-06 — Alert enabling-tool name drift (Low)

`amendmentAlerts` emits `enablingTool: 'apply_amendment'` (soil-amendments.ts:279,288) but the registered tool is `apply_soil_amendment` (registry/soil-amendments.ts:21); no `apply_amendment` name exists anywhere in `src/`, so `findTool(alert.enablingTool)` fails. **Evidence: source-verified.**
- **Fix.** Emit `apply_soil_amendment` in both alert branches.
- **Positive regression.** Every amendment alert's `enablingTool` resolves via `findTool`.
- **Negative regression.** No alert advertises an unregistered tool name.

## Resolved / now-fixed (verified this re-run)

- **Long-duration expiry:** previously stale "730-day record shrinks to capped `untilDay`" concern is **resolved** in current source by `durationDays`, `untilYearIndex`, `amendmentDurationDays`, `amendmentEndOrdinal` (soil-amendments.ts:94-130,192-203).
- **Re-verified open:** F-01 through F-06 all reproduce against current source; none is downgraded to resolved.

## Non-findings (source-verified PASS)

Single registry entry, duplicate-name guard, closed schemas, phase gating, at-most-once ledger posting, non-destructive rejections, idempotent repeats, live Night effect, wired alerts and invariant coverage. No money-mint or harness-crash path was found in the audited seam.
