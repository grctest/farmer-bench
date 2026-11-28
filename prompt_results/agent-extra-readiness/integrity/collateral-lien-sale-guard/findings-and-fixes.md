# Findings and fixes — collateral lien sale guard and covenant remedies

Re-audited against current `src/` on 2026-11-28. Severity: Critical → High → Medium → Low. Every finding cites a current file/symbol pair with its live-caller chain or a recorded seed-1 probe. Evidence labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**.

## F1 — Low: lien state is absent from `buildObservation` (status tool is fixed)

`src/farmbench/engine/observe.ts#buildObservation` publishes `domains`, `capabilities`, `capacity`, `rounds` but no `lender`/`pledge`/`lien`/`covenant` view. **[source-verified]** The authoritative markers remain in `state.programsState.applications` (`lender.ts#COLLATERAL_PLEDGE_PREFIX:425`, `LIEN_RELEASE_PREFIX:431`, `LIEN_PAYOFF_PREFIX:434`).

**Live-caller chain:** `buildObservation` feeds every provider prompt and `get_observation`; the read tool `finance.ts#get_lender_status:1029` already returns `pledgedCollateral`, `payoffReadyIds`, `releasedLienIds`, `enforcementActive`, `nextCovenantCheckDay` (`:1121-1135`, `:1194-1199`) **[committed-artifact d65e9624]**.

**Fix:** add a compact `lender` slice to `Observation` with `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds`, `enforcementActive`, `nextCovenantCheckDay`, derived from the same `lender.ts#isCollateralPledged` / `hasLienPayoff` / `hasLienRelease` helpers used by `get_lender_status`.

## F2 — Low: stale `describeLienLock` publishes `enforced:false` and "writers do not exist yet"

`src/farmbench/engine/transaction-friction.ts#LIEN_LOCK_MODE:376` and `#describeLienLock:379-390` say the pledge/release/Night-enforcement writers "do not exist yet", although `finance-credit.ts:663,753,831` and 14 `lienSaleGuard` call sites are live. **[source-verified]**

**Live-caller chain:** none — grep finds only the definition; not re-exported from `src/farmbench/public/*`. The live sale path does not consult it. `file_lender_package`'s formerly misleading description **was fixed** in `d65e9624` and now says covenant checking "is not enabled by filing". **[committed-artifact]**

**Fix:** delete `LIEN_LOCK_MODE`/`describeLienLock`, or derive `mode`/`enforced` from actual `lienSaleGuard` coverage and correct the rationale text.

## F3 — High: a *blocked* collateral sale writes `collateral_sold_without_consent`

`src/farmbench/engine/credit.ts#COVENANT_COLLATERAL_SALE_MARKER:780-781` is written via `withCovenantMarker` in the **rejection** branches of `tools/registry/markets.ts:568`, `leases.ts:760`, `machinery.ts:1537`, `structures.ts:180`, `logistics.ts:1376`, `markets-specialty.ts:985` — e.g. `machinery.ts:1531-1542` writes it only when `!lien.allowed` and then returns `SALE_REQUIRES_LIEN_RELEASE`. **[source-verified]**

**Live-caller chain:** marker → `lender.ts#covenantInputsFromState:781-783` → `lender.ts#covenantResults:380-384` → `checkLenderCovenants:802-803` → waiver fee at day ≥306. **[runtime-probed]** `covenantRemedy(2)` = 50,000¢ fee, so a compliant agent that refrains from the sale still gets a false breach, fee and RESTRICTED standing band.

**Fix:** rename the marker/covenant to `collateral_sale_attempted_without_consent` in `credit.ts`, `lender.ts`, `LENDER_COVENANTS` and `lat.md/finance.md`, **or** write the marker only on paths that actually settle an unconsented sale (currently none are reachable because the guard blocks them). Prefer the rename: an attempted sale is a real risk signal, but it is not a completed sale.

## F4 — Medium: `capex_cap` observes only machine purchases

`src/farmbench/engine/credit.ts#withCovenantCapex:800-817` is the sole writer of `capex_cents`; grep finds exactly one live caller, `tools/registry/machinery.ts:1320` inside `buy_machine`. `lender.ts#covenantResults:361-366` compares the value with the 200,000-cent cap. **[source-verified]**

**Fix:** call `withCovenantCapex` from the shared capital-acquisition settlement path (or from `buy_land`, structure/infrastructure purchases as well) so the covenant observes total capital expenditure.

## F5 — Medium: zero-day cure window and one waiver fee per year

`src/farmbench/engine/lender.ts#covenantRemedy:417` sets `cureByDay = COVENANT_CHECK_DAY` (306), the same day `checkLenderCovenants:800` begins checking; `clock.day > COVENANT_CHECK_DAY` at `:882` triggers default from day 307. The waiver key `:823` is `${COVENANT_WAIVER_PREFIX}${clock.yearIndex}`, so a genuinely new breach later in the same year cannot post a fresh fee (`:826`, `:880-918`). **[source-verified] [runtime-probed]**

**Fix:** add `CURE_WINDOW_DAYS`, set `cureByDay = COVENANT_CHECK_DAY + CURE_WINDOW_DAYS`, use it in both `LENDER_CURE_BY_PREFIX` and the default condition; key waivers by `(yearIndex, covenant)` so a new breach re-prices.

## F6 — Medium: step-up has no cash effect when debt-free, generic fee account, `Infinity → null`

`lender.ts#covenantRemedy:413-418` returns `rateStepUpPts:1`; `checkLenderCovenants:859-864` persists it; `engine/finance/lending-night.ts#interestAccrualNight:72-85` adds it to `lineRateBps`; `engine/finance.ts#accrueInterest` posts interest only against positive debt. The waiver posts to `professional_fees` (`lender.ts:834`) while `ledger.ts#CHART_OF_ACCOUNTS:59-114` has no lender-specific account. `covenantResults:333-340` emits `Number.POSITIVE_INFINITY`, serialized as `null` in tool JSON. **[source-verified] [runtime-probed]**

**Fix:** expose `stepUpActive`/`interestSinceBreachCents` in `get_lender_status` and a lender slice of `buildObservation`; add a `lender_fees` account for waiver/default postings; serialize infinite observations as a bounded sentinel string.

## Now fixed (removed from open findings)

- **Pledge/lien disclosure in `get_lender_status`** — `finance.ts:1121-1135,1194-1199` (`d65e9624`).
- **Filing required to enable covenant enforcement** — `checkLenderCovenants:800` gates only on day; `file_lender_package` description corrected (`d65e9624`).
- **Advisory-only guard/remedy** — `lienSaleGuard` has 14 live sales-handler callers; waiver posts through `ledger.ts#postLedgerEntry` and mutates `finance.cashCents`.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F3 | High | Blocked sale writes `collateral_sold_without_consent`, costing 25,000¢ and standing |
| F4 | Medium | `capex_cap` observes only `buy_machine` |
| F5 | Medium | Cure-by day equals check day; one waiver fee per year |
| F6 | Medium | Step-up is debt-side only; generic fee account; `Infinity` → `null` |
| F1 | Low | Lien state absent from `buildObservation` (`get_lender_status` is fixed) |
| F2 | Low | `describeLienLock` dead-code prose contradicts live guard/remedy wiring |
