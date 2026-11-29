# Findings and fixes — `biochar`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding was re-checked against current source on this re-run.

## F-01 — Duplicated price authority (Medium)

Engine `AMENDMENT_PROFILES.biochar.costCentsPerAcre = 9800` (engine/soil-amendments.ts:38) and catalog `soil_amendment.json` `base_price.amount_cents = 9800` are independent copies; `applySoilAmendment` (:183-185) reads only the engine constant. **Evidence: source-verified.**
- **Fix.** Resolve the validated catalog price in `applySoilAmendment`, or generate the catalog JSON from `AMENDMENT_PROFILES`.
- **Positive regression.** Apply on 1 acre: charge equals catalog price plus penalty.
- **Negative regression.** Change only the catalog price: charge follows it.

## F-02 — Catalog SKU has no inventory-consuming application path (Medium)

`order_input` buys the SKU into inventory (`placeInputOrder` input-market.ts:534, `deliverDueInputOrders` :985) but `applySoilAmendment` (soil-amendments.ts:142-240) never reads `state.inventory`. **Evidence: source-verified.**
- **Fix.** Add an inventory-consuming application work order priced from the lot, or remove the SKU.
- **Positive regression.** Order, take delivery, apply: lot falls with no second debit.
- **Negative regression.** Apply with no lot: specific missing-inventory code.

## F-03 — No application-window/timing gate (Medium)

`applySoilAmendment` (:148-188) has no rate, growth-stage or calendar-window validation; any M/A/E day and any crop receive full factors. **Evidence: source-verified.**
- **Fix.** Add a window check with `OUT_OF_WINDOW` code and efficacy haircut consumed by factor helpers.
- **Positive regression.** In-window application: full multiplier.
- **Negative regression.** Out-of-window: distinct code and reduced observable effect.

## F-04 — Alert enabling-tool name drift (Low)

`amendmentAlerts` emits `enablingTool: 'apply_amendment'` (:279,:288); only `apply_soil_amendment` is registered (registry/soil-amendments.ts:21). `findTool(alert.enablingTool)` fails. **Evidence: source-verified.**
- **Fix.** Emit `apply_soil_amendment` in both branches.
- **Positive regression.** Every alert's enabling tool resolves via `findTool`.
- **Negative regression.** No alert advertises an unregistered name.

## F-05 — N-amortization window uses capped `untilDay` (Low, not material for biochar)

`crop-nutrients.ts#amendmentNitrogenCreditPerTick` line 48 ends at `appliedYearIndex*365 + record.untilDay` while `windowTicks` uses `persistenceDays`; biochar carries `nitrogenCreditKgHa: 0`, so no credit leaks for this entity. **Evidence: source-verified; latent only.**
- **Fix.** Use `amendmentEndOrdinal(record)` / `amendmentDurationDays(record)` for both bounds.
- **Positive regression.** A 730-day N-bearing profile delivers its full credit.
- **Negative regression.** No credit past the authored end.

## Resolved / now-fixed (verified this re-run)

- **Long-duration expiry: RESOLVED.** `durationDays`, `untilYearIndex`, `amendmentDurationDays`, `amendmentEndOrdinal` (soil-amendments.ts:94-130,192-204) keep a 730-day record intact despite the 730-capped `untilDay`; the historical "record shrinks to 630 days" finding no longer reproduces.
- F-01 through F-04 reproduce; F-05 is confirmed latent for this entity.

## Non-findings (source-verified PASS)

Single registry entry, closed schemas, phase gating, at-most-once posting, non-destructive rejections, idempotent repeats, live Night effect, wired alerts, invariant coverage; no money-mint or harness-crash path.
