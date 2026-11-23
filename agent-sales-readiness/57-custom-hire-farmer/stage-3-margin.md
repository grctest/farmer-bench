# Stage 3 — Margin

The agent needs the margin basis of a custom job — revenue less fuel, labour, wear and travel — to reach cash, not just a display field. **It does.** `customWorkMarginCents` has a live caller inside `record_ancillary_income` and its result (net of liability) is posted to the cash ledger; the seed-1 probe observed +6,000 cents on a zero-cost capped job. The seam is real but the helper is repurposed with `rateCents:1`, and the documented machine-hours consumption does not exist in the tool path.

## What works

- `customWorkMarginCents(options)` computes `customWorkRevenueCents(rate, units) − customWorkCostCents({fuel,labor,wear,travel})` (`src/farmbench/engine/ancillary-income.ts:94-130`) and is called at `src/farmbench/tools/registry/finance.ts:1904-1911`. [[lat.md/enterprise-economics#Ancillary income]]
- The handler derives `netCents = marginCents − liabilityCents` (`:1912`), then posts a balanced `postLedgerEntry` with `cash` debit for positive net (`:1931-1938`), `cash` credit for negative net (`:1939-1947`), expense debits to `fuel`/`labor`/`repairs`/`contractor_expense` (`:1948-1983`), `custom_work` income credit (`:1984-1992`) and `losses` debit for liability (`:1993-2001`). It rewrites `state.finance.cashCents = accountBalanceCents(ledger,'cash')` (`:2003-2015`). [[lat.md/validity-evidence#Baselines]]
- `custom_work` is a genuine P&L income account in `CHART_OF_ACCOUNTS` (`src/farmbench/engine/ledger.ts:77`) and is consumed by tax/financial reporting (`engine/tax.ts:367`, `engine/finance/tax-audit-night.ts:51`). `tests/unit/engine/waste-rumour-ancillary.test.ts:231-236` asserts its income type; `tests/unit/tools/tier0-money-exploits.test.ts:62-75` proves a cost-heavy job debits cash and posts 2,000 cents to `fuel` while the ledger stays balanced.
- The probe's first call returned `grossCents:100000, recordedCents:6000, costCents:0, netCents:6000` and cash increased from 10,000,000 to 10,006,000 — the margin basis reached cash.

## What is broken or missing for an AI agent

- **F-06 — the margin helper is used in a degenerate way.** At `:1904-1911` the handler calls `customWorkMarginCents({ rateCents: 1, units: recordedCents, fuelCents, laborCents, wearCents, travelCents })`. Since `customWorkRevenueCents` multiplies `rate × units` (`ancillary-income.ts:94-101`), passing `1 × recordedCents` means "margin" is simply `recordedCents − costs`; the helper's documented rate/units semantics are bypassed, and the real published rate (`listedOffer.rateCents`, `:1789`) is used only to build gross. This works numerically but the two price paths can drift apart if either is changed.
- **F-06 — documented capacity consumption is absent.** The module doc claims every source "consumes owner or worker hours, machine hours or risk" (`ancillary-income.ts:5-6`). The tool checks only owner hours against a hard-coded 12-hour day (`finance.ts:98`, `:1806-1823` via `ownerHourConflict`, `ancillary-income.ts:72-79`); there is no machine-hour, crew or contractor-capacity linkage to `bookContractor`/`applyContractorBookings` (`machinery.ts:1148,1047`; [[lat.md/machinery-labor#Contractor capacity]]). A custom job can be settled without owning or freeing a machine.
- **Caller-supplied costs are trusted.** `fuelCents/laborCents/wearCents/travelCents` come straight from `numberArg(input, ...)` with only `Math.max(0, Math.round(...))` (`:1855-1870`). An agent can understate costs to inflate `netCents`; the only brake on the resulting cash is the gross phase cap, not a catalog-derived cost basis. [[lat.md/catalog-domains#Registers and realism data]]
- **Stale source header.** `ancillary-income.ts:1` still says other helpers are "public API only" though `customWorkMarginCents` and the rest are live; an agent reading source to plan would wrongly conclude the margin math is advisory.

## How to fix

1. Call `customWorkMarginCents` with the published `rateCents`/`units` (or derive a single `recordedCents` basis helper) so there is one authoritative revenue computation shared with `ancillaryIncomeCents`; echo both in the result data.
2. Derive fuel/labour/wear/travel from catalog rates and the job's units/machine hours rather than caller arguments, or validate them against published ceilings; make the anti-mint exploit suite drive this path.
3. Bind custom work to a machine/operator or contractor capacity in the same way crop work orders bind resources, and update or delete the misleading doc header and the `ancillary-income.ts:5-6` claim.

## Evidence

Source-verified: `src/farmbench/engine/ancillary-income.ts:1,5-6,72-79,94-130`; `src/farmbench/tools/registry/finance.ts:98,1789,1806-1823,1855-1870,1904-1915,1930-2015`; `src/farmbench/engine/ledger.ts:77`; `src/farmbench/engine/tax.ts:367`; `src/farmbench/engine/finance/tax-audit-night.ts:51`; `src/farmbench/engine/machinery.ts:1047,1148`; `tests/unit/engine/waste-rumour-ancillary.test.ts:231-236`; `tests/unit/tools/tier0-money-exploits.test.ts:62-75`. Seed-1 probe (ran): +6,000 cents cash on a capped zero-cost job; no machine/crew binding was present in the result. [[lat.md/enterprise-economics#Ancillary income]] [[lat.md/machinery-labor#Contractor capacity]]
