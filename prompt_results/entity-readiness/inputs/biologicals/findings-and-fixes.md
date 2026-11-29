# Findings and fixes — `mycorrhizal_inoculant / seed_treatment`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding was re-checked against current source on this re-run.

## F-01 — Duplicated price authority (Medium)

Engine `AMENDMENT_PROFILES.mycorrhizal_inoculant.costCentsPerAcre = 2600` and `.seed_treatment = 1500` (soil-amendments.ts:47,56) duplicate the catalog `soil_amendment.json` prices; `applySoilAmendment` (:183-185) reads only the engine constants. **Evidence: source-verified.**
- **Fix.** Resolve validated catalog prices in `applySoilAmendment`, or generate the catalog rows from `AMENDMENT_PROFILES`.
- **Positive regression.** Apply each biological on 1 acre: charge equals its catalog price plus penalty.
- **Negative regression.** Change only a catalog price: the charge follows it.

## F-02 — No inventory-consuming paid application path (Medium)

`order_input` buys both SKUs into inventory (`placeInputOrder` input-market.ts:534), but `applySoilAmendment` (soil-amendments.ts:142-240) never reads `state.inventory`. Only the prepaid treated-seed path is inventory-linked. **Evidence: source-verified.**
- **Fix.** Add an inventory-consuming application work order priced from the lot, or remove the two paid SKUs.
- **Positive regression.** Order, take delivery, apply: lot falls with no second debit.
- **Negative regression.** Apply with no lot: specific missing-inventory code.

## F-03 — No application-window/timing gate (Medium)

`applySoilAmendment` (:148-188) has no rate, growth-stage or calendar-window validation; the short 60/120-day windows are not matched to a recommended application window. **Evidence: source-verified.**
- **Fix.** Add a window check with `OUT_OF_WINDOW` code and efficacy haircut consumed by `amendmentUptakeFactor`.
- **Positive regression.** In-window application: full 1.12/1.05 multiplier.
- **Negative regression.** Out-of-window: distinct code and reduced observable effect.

## F-04 — Alert enabling-tool name drift (Low)

`amendmentAlerts` emits `enablingTool: 'apply_amendment'` (:279,:288); only `apply_soil_amendment` is registered (registry/soil-amendments.ts:21). **Evidence: source-verified.**
- **Fix.** Emit `apply_soil_amendment` in both branches.
- **Positive regression.** Every alert's enabling tool resolves via `findTool`.
- **Negative regression.** No alert advertises an unregistered name.

## F-05 — Duplicate N-credit helper (Low, latent)

`soil-amendments.ts#amendmentNitrogenCredit` (:372-383) is used only by the status tool, while Night agronomy uses `crop-nutrients.ts#amendmentNitrogenCreditPerTick` (:38-54); both profiles carry zero N so no divergence is material here. **Evidence: source-verified; latent only.**
- **Fix.** Share one canonical window function.
- **Positive regression.** Status N credit equals Night credit.
- **Negative regression.** No phantom credit on a late application.

## Resolved / now-fixed (verified this re-run)

- **Treated-seed double charge: RESOLVED.** `recordPrepaidAmendment` (soil-amendments.ts:303-339) is called from `applyPlantCompletion` and posts no ledger entry; the historical double-charge finding no longer reproduces.
- **Stacking bound: confirmed live.** `MAX_AMENDMENTS_PER_FIELD = 6` and `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2` bound simultaneous stacking.
- F-01 through F-04 reproduce; F-05 is latent for this entity.

## Non-findings (source-verified PASS)

Single registry entry, closed schemas, phase gating, at-most-once posting, non-destructive rejections, idempotent repeats, live Night effect, wired alerts, invariant coverage; no money-mint or harness-crash path.
