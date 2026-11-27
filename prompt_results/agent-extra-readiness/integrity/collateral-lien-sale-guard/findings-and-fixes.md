# Findings and fixes — collateral lien sale guard and covenant remedies

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain. No runtime probe was run (bun unavailable); see [README.md](README.md).

## F1 — High: the agent cannot see pledge or lien state on any read surface

**File/symbol:** `src/farmbench/tools/registry/finance.ts#get_lender_status:1029-1175` builds its `data` object at `:1136-1175` with 15+ keys and no pledge, payoff, lien-release, or enforcement-window field. `src/farmbench/engine/observe.ts#buildObservation` has no `pledge`/`lien`/`collateral`/`covenant` occurrence at all.

**Live-caller chain:** `get_lender_status` is registered at `finance.ts:1029` and dispatched via the normal tool registry; `buildObservation` feeds every provider prompt and `get_observation`. Both are reachable, but the authoritative markers live only in `state.programsState.applications` (`lender.ts#COLLATERAL_PLEDGE_PREFIX:425`, `LIEN_RELEASE_PREFIX:431`, `LIEN_PAYOFF_PREFIX:434`).

**Impact:** an agent must pledge blind and can only infer a lien from a failed sale. It cannot plan payoff → release → sale or verify that enforcement is active.

**Fix:** add `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds`, `enforcementActive`, `nextCovenantCheckDay` to `get_lender_status.data`, derived from `isCollateralPledged`, `hasLienPayoff`, `hasLienRelease`, and `COVENANT_CHECK_DAY`; add a compact `lender` view with the same fields to `buildObservation`.

## F2 — High: published descriptions contradict the live enforcement wiring

**File/symbol pairs:** `src/farmbench/tools/registry/finance-credit.ts#file_lender_package:491` tells the agent "these markers activate covenant checking at the covenant review day", but `src/farmbench/engine/lender.ts#checkLenderCovenants:795-803` now gates only on `clock.day < 306` — the filed-document early return is gone. `src/farmbench/engine/transaction-friction.ts#LIEN_LOCK_MODE/describeLienLock:362-390` still publishes `mode:'memo_only'`, `enforced:false`, and says the three writers "do not exist yet", although `pledge_collateral` (`finance-credit.ts:663`), `pay_off_lien` (`:831`), `release_lien` (`:753`) and 14 guard call sites are live.

**Live-caller chain:** `checkLenderCovenants` ← `lending-night.ts#covenantsNight:163` ← `finance-system.ts:144`; `describeLienLock` has **no** live caller and is only re-exported publicly.

**Impact:** documentation-driven agents will believe filing is required to enable enforcement and that liens are advisory, changing their plans in the wrong direction.

**Fix:** rewrite the `file_lender_package` description to describe line-limit/spread effects only; delete `LIEN_LOCK_MODE`/`describeLienLock` or derive them from the actual guard coverage so `enforced` is truthful.

## F3 — Medium: a *blocked* collateral sale writes the `collateral_sold_without_consent` breach marker

**File/symbol:** `src/farmbench/engine/credit.ts#COVENANT_COLLATERAL_SALE_MARKER:780-781` feeds `lender.ts#covenantInputsFromState:781-783` → `covenantResults:380-384`. Writers are the **rejection** branches of `tools/registry/markets.ts:568`, `leases.ts:760`, `machinery.ts:1525`, `structures.ts:180`, `logistics.ts:1376`, and `markets-specialty.ts:985` — e.g. `machinery.ts:1519-1532` writes the marker only when `!lien.allowed`, then returns `SALE_REQUIRES_LIEN_RELEASE`.

**Impact:** an agent that correctly refrains from a pledged sale still records a "sold without consent" breach, which at day 306 produces a 25,000-cent waiver fee and RESTRICTED band. The marker name does not match the fact it records.

**Fix:** either rename the covenant/marker to `collateral_sale_attempted_without_consent` in `credit.ts`, `lender.ts`, `LENDER_COVENANTS` and `lat.md/finance.md`, or write the marker only on paths that actually settle an unconsented sale (currently none are reachable because the guard blocks them).

## F4 — Medium: `capex_cap` only observes machine purchases

**File/symbol:** `credit.ts#withCovenantCapex:800-817` is the sole writer of `capex_cents` and has exactly one live caller, `tools/registry/machinery.ts:1308` inside `buy_machine`. Land (`buy_land`), structures and infrastructure purchases never increment it, yet `lender.ts#covenantResults:361-366` compares it with a 200,000-cent cap.

**Fix:** call `withCovenantCapex` from the shared purchase settlement path (or from each capital-acquisition tool) so the covenant observes total capital expenditure rather than only machinery.

## F5 — Medium: zero-length cure window and one waiver fee per year

**File/symbol:** `lender.ts#covenantRemedy:401-419` sets `cureByDay = COVENANT_CHECK_DAY` (306), the same day `checkLenderCovenants:795` begins checking and posts the fee; `clock.day > COVENANT_CHECK_DAY` at `:882` triggers default from day 307. The waiver key at `:823` is `${COVENANT_WAIVER_PREFIX}${clock.yearIndex}`, so later breaches in the same year cannot post a fresh fee (`:880-918`).

**Fix:** add `CURE_WINDOW_DAYS`, set `cureByDay = COVENANT_CHECK_DAY + CURE_WINDOW_DAYS`, and use that value in both `lender_cure_by:*` and the default condition; key waivers by `(yearIndex, covenant)` so a genuinely new breach re-prices.

## F6 — Medium: rate step-up has no cash effect on a debt-free farm, and the fee is mis-bucketed

**File/symbol:** `lender.ts#covenantRemedy:413-418` returns `rateStepUpPts:1`; `checkLenderCovenants:859-864` persists it; `finance/lending-night.ts#interestAccrualNight:72-85` adds it to `lineRateBps`; `engine/finance.ts#accrueInterest` posts interest only against a positive debt balance. `checkLenderCovenants:833-842` books the waiver to `professional_fees`, while `ledger.ts#CHART_OF_ACCOUNTS:59-114` has no lender-specific fee account. `covenantResults:333-340` can emit `Infinity`, which serializes to `null` in tool JSON.

**Impact:** on the seed-1 opening (no debt) the only settlement delta from a breach is the one-time fee; the "rate step-up" is invisible in `get_lender_status` (F1).

**Fix:** expose `stepUpActive`/`interestSinceBreachCents` in status/observation, add a `lender_fees` account for waiver/default postings, and serialize infinite observations as a bounded sentinel string.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | No pledge/lien/payoff field in `get_lender_status` or `buildObservation` |
| F2 | High | `file_lender_package` description and `LIEN_LOCK_MODE` contradict live checks/guard |
| F3 | Medium | Blocked sale attempts write `collateral_sold_without_consent` |
| F4 | Medium | `capex_cap` observes only `buy_machine` |
| F5 | Medium | Cure-by day equals check day; one waiver fee per year |
| F6 | Medium | Step-up is debt-side only; generic fee account; `Infinity` → `null` |
