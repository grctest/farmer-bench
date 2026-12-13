# Findings and fixes - biogas digester

Evidence base: current source; no runtime probe was performed. Statuses re-derived from today's code; prior ids kept only where the same defect remains.

## Open findings

### EN-BG-01 - Flat payment survives feedstock loss (Medium)

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#buildDigester` (head gate `:1082-1094`), `#settleBiogasRevenue` (`:1234-1255`).
- **Symptom:** The 100-head gate runs only at build. `settleBiogasRevenue` pays the full 1,000,000c flat contract from the record regardless of current head; the only head-dependent output is digestate, which floors at `max(1, head x 10)` kg. An agent can build at 100 head, sell the herd, and keep collecting the annual payment (and 1 kg of digestate) forever.
- **Why it matters:** a revenue stream decoupled from the resource that justifies it; economically exploitable and inconsistent with the head-gated build.
- **Fix:** either require a minimum live head at settlement (refuse or reduce with a registered code and an enabling tool), or explicitly document the contract as feedstock-independent in `BIOGAS_REVENUE_IS_FLAT`'s doc and the status payload. If kept flat, add a maintenance/permit obligation so the facility is not free to hold.
- **Regression:** positive - settlement with 100 head pays 1,000,000c and mints 1,000 kg; negative - settlement with 0 head is refused (or reduced) and mints no more than the documented floor, with no cash mint beyond the contract.

### EN-BG-02 - Advertised NAV delta disagrees with NAV (Medium)

- **Where:** `digesterNavDeltaCents` (`:1035-1042`), used at `:1090` and `:1200`; `computeNav` (`src/farmbench/engine/scoring.ts`).
- **Symptom:** The function returns `1,000,000 + 1,200,000 - 2,000,000 - 200,000 = 0`, advertised as the build's NAV delta, while the build actually moves holding NAV by `1,200,000 - 2,000,000 - 200,000 = -1,000,000c`. It also differs in method from the energy quote.
- **Fix:** return the measured `computeNav` difference (or rename to `seasonMarginCents`) and use one method across diversified enterprises; if the intent is "revenue recovers the NAV loss in one season", publish that as separate fields (`navDeltaCents`, `annualRevenueCents`) rather than folding revenue into an asset delta.
- **Regression:** positive - `data.navDeltaCents` equals `computeNav(after) - computeNav(before)`; negative - a test rejects the revenue-inclusive figure and asserts the head-gate refusal quotes the same value the build would post.

### EN-BG-03 - Digestate bypasses manure setback/winter gates (Medium)

- **Where:** `applyDigestate` (`:1513-1622`, nutrient write at `:1590-1598`); compare `applyFinishedCompost` (`src/farmbench/engine/manure-storage.ts:984-1064`).
- **Symptom:** Digestate is applied through `applyNutrients` directly. No `manureSetbackCheck`, no `manureWinterSpreadAssessment`, no application window, and no violation record. Finished compost - also a manure product - runs `applySoilAmendment` plus both manure gates and records a violation on a breach or unknown distances.
- **Why it matters:** a manure-derived product can be spread near water/wells/houses or during a winter ban with no flag, no efficacy cut and no compliance record; inconsistent treatment of two manure products.
- **Fix:** route digestate through the same gates (or a shared helper) before `applyNutrients`: resolve distances, run `manureSetbackCheck` and `manureWinterSpreadAssessment` with the digestate profile, cut efficacy or record a violation exactly as `applyFinishedCompost` does, and return the assessment in the tool data.
- **Regression:** positive - application inside setbacks in winter returns the gate data, applies the reduced nutrient amount and records one violation; negative - a compliant spring application applies full N with no violation and the same inventory consumption.

### EN-BG-04 - Biogas revenue report and digestate ledger are inconsistent (Low)

- **Where:** `src/farmbench/tools/registry/diversification.ts:356-378`; `diversified-enterprises.ts:1256-1301`.
- **Symptom:** The engine returns `revenueCents = 1,000,000 - digestateCost` (999,000), but the tool overwrites it with `DIGESTER_ANNUAL_REVENUE_CENTS` (1,000,000), while cash actually rises by `1,000,000 - digestateValue - digestateCost` (997,000 at 100 head). Separately, digestate value is debited to `fertilizer` at production and the consumed value is debited to `fertilizer` again at application, so the same input is expensed twice in the ledger.
- **Fix:** report `netCashCents` (the true delta) and keep gross/coproduct as separate labelled fields; at production, debit `inventory` only (with the cash cost as the inventory's basis) rather than `fertilizer`, so application is the single expense point.
- **Regression:** positive - reported net cash equals the ledger cash delta; negative - a test asserts `fertilizer` is charged once across production + application.

### EN-BG-05 - No settlement deadline, Night caller or alert (Low)

- **Where:** `settleBiogasRevenue` callers (tool only); `digesterStatus.settlementDueDay: 365` (`diversification.ts:531`).
- **Symptom:** The annual settlement is manual on any day, nothing warns at year end, and a skipped year is forfeited because the once key and stamp only cover the current year (no catch-up).
- **Fix:** add a year-end notice/opportunity naming `settle_biogas_revenue` when `lastSettledYearIndex !== clock.yearIndex`, and state the forfeiture in the status.
- **Regression:** positive - an unsettled digester after day 330 raises the notice; negative - a settled digester raises nothing and a second settlement is still `ALREADY_SETTLED`.

### EN-BG-06 - Digester-only farms never get the energy export slice (Low)

- **Where:** `src/farmbench/engine/observe-views.ts:1346-1357`; `digesterNavDeltaCents` (`:1035-1042`).
- **Symptom:** `energyExport` is gated `exportableKwh > 0 || digesterNavDeltaCents() > 0`; the second operand is exactly 0, so it never holds. The slice's `digesterAnnualRevenueCents` field is therefore unreachable for a digester-only farm.
- **Fix:** gate on `(state.extendedSystems?.diversified?.digesters.length ?? 0) > 0` instead of the constant comparison.
- **Regression:** positive - a digester-only farm gets the slice; negative - a farm with neither meter nor digester gets none.

### EN-BG-07 - Structure capacity is a stale build-time head count (Low)

- **Where:** `buildDigester` structure write (`:1180-1190`).
- **Symptom:** `capacity: head` is stamped at build and never refreshed, so after herd changes the structure shows the old number while `digesterStatus.herdHead` shows the live one.
- **Fix:** report the current head in status and treat structure capacity as nameplate (rename `capacityUnit: 'head_nameplate'` or refresh it on settlement).
- **Regression:** positive - status shows nameplate and live head distinctly; negative - no settlement amount changes.

## Re-derived as resolved in current source (not open)

| Prior item | Current evidence |
|---|---|
| Decommission-discharge seam | `retireDiversifiedEnterprise` discharges each asset once under a once key, clears records, refuses when cash + proceeds cannot cover (`:1398-1510`). |
| Observation mislabel (digester revenue from navDelta) | `digesterStatus.annualRevenueCents` reads the installed record (`diversification.ts:526-527`). |
| Caller-supplied kWh/price | Export tools echo those args and read the state meter (`diversification.ts:106-108`; `power-system.ts:596-616`). |
| Missing once-per-year guard and unregistered codes | `biogasSettlementOnceKey` guard (`:1227-1233`); codes registered in `tools/tool-codes.ts`. |
