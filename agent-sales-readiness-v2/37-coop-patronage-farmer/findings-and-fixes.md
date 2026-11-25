# Findings and fixes — co-op patronage farmer (v2)

Original re-audit of the co-op cash/equity/NAV loop against current source. Every section-4 symbol and every helper named by [[lat.md/community-welfare#Community and welfare#Cooperatives]] was opened and traced across `src/` and `tests/`; Night order, ledger postings, NAV pricers, tool registration and the committed artifact were checked. Three fixed-seed probe attempts failed with the shared-mount EIO before any tool call; no runtime result is fabricated.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `get_coop_equity` honours caller `equityCents`/`haircutPct`, contradicting the NAV pricer. | 1, 3, 7 |
| F-02 | Medium-High | No co-op delivery tool and no buyer-standing effect from patronage. | 1, 7, 8 |
| F-03 | Medium | `patronageCents`, `retainedMarginCents`, `coopFailureLossCents` are published helpers with no production callers. | 2, 6 |
| F-04 | Medium | Unpaid-check exposure has no writer; `COOP_STATUS` notice is a fixed string. | 6 |
| F-05 | Medium | No patronage-due / failure-pending observation; no eligible-volume quote. | 1, 2 |
| F-06 | Medium-High | No co-op driver or artifact in the fixed-seed reference year. | 8 |
| F-07 | **Info (works)** | Split, 0.5% basis, cash/equity postings, taxability, capital calls and failure write-down are live. | 2–6, 8 |
| F-08 | Info (probe limitation) | Three `--seed 1` attempts aborted on 9p EIO while loading CLI command modules. | 7, 8 |
| F-09 | Low | Two income lists agree only via `Math.max`; day-365 cutoff and affordability timing are not agent-visible/best-placed. | 4, 5 |

---

## F-01 — High — caller-overridable co-op valuation

- **Evidence:** `get_coop_equity` (`src/farmbench/tools/registry/finance.ts:1171-1204`) reads `haircutPct` (`:1179-1183`) and `equityCents` (`:1184-1188`) from tool arguments, calls `coopEquityValueCents(equityCents, haircutPct)` (`:1189`) and echoes `haircutPct` (`:1195`). Scoring instead hardcodes `COOP_EQUITY_HAIRCUT_PCT` through `defaultPricers.coopEquity` (`src/farmbench/engine/scoring.ts:146-147`). The tool also shares `action: 'get_coop'` with `get_coop_status` (`src/farmbench/tools/registry/observe.ts:1223`).
- **Effect:** an agent can be told a face-value or arbitrary co-op equity figure that disagrees with benchmark NAV, undermining the "equity half is haircut in scoring" check.
- **Fix:** make the tool state-derived and ignore/echo caller overrides as `ignoredArgs`, or return both authoritative `scoringValueCents` and labelled `whatIf` value; rename one `get_coop` action; add a test tying the tool value to `defaultPricers.coopEquity(state)`. [[lat.md/scoring#NAV and outcomes]]

## F-02 — Medium-High — no co-op delivery or standing path

- **Evidence:** no `deliver_to_coop`-style tool exists in `src/`, and `COUNTERPARTY.coop` (`src/farmbench/engine/reputation.ts:26`) is never used by co-op code. `patronageNight` eligibility is the generic ledger sum of `crop_sales + livestock_sales` (`src/farmbench/engine/finance/transfers-night.ts:54-58`) and posts no reputation call (`:42-120`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- **Effect:** an agent cannot earmark a delivery, see an eligible-volume quote, or earn standing from patronage; "deliveries and patronage" are an accounting side effect of generic sales.
- **Fix:** add a co-op channel sale/delivery tool with an identifiable posting and call `recordSaleReputation(state, COUNTERPARTY.coop, cashCents)` at distribution (or remove the unused key).

## F-03 — Medium — dead published co-op helpers

- **Evidence:** `patronageCents` and `retainedMarginCents` (`src/farmbench/engine/coop.ts:51-76`) appear only in their definitions, tests (`tests/unit/engine/lender-cooperative-label-constraints.test.ts:212-213`) and public barrels. `coopFailureLossCents` (`src/farmbench/engine/coop-system.ts:27`) likewise has no production caller; the live write-down recomputes from the ledger balance (`:181-183`) and `coopPatronageCents` (`:19`) is used instead.
- **Effect:** a planner reading the published helpers can size a distribution or loss with a function the run never calls.
- **Fix:** route `coopPatronageCents` through `patronageCents`, wire `coopFailureLossCents` into a read or the write-down, or delete them from the public barrels.

## F-04 — Medium — unpaid-check exposure and notice are cosmetic

- **Evidence:** `writeDownCoopFailure` reads `programsState.funds['coop_unpaid_check_<year>']` (`coop-system.ts:172-175`) but grep across `src/` finds no writer for that key. `statusNoticesNight` emits a fixed `COOP_STATUS` message `'Co-op status updated'` (`src/farmbench/engine/finance/compliance-night.ts:280-281`).
- **Effect:** the documented unpaid-check exposure is always zero and the Night "status" notice cannot reveal a pending failure to the agent.
- **Fix:** populate the funds key from real unpaid checks or remove the exposure term; derive the notice from state. [[lat.md/tool-domains#Tool domains#Result codes]]

## F-05 — Medium — patronage due and failure pending are invisible

- **Evidence:** the `coopPatronage` observation slice (`src/farmbench/engine/observe.ts:757-763`; populated at `src/farmbench/engine/observe-views.ts:753-760`) has `cashPatronageCents`, `taxableIncomeCents`, `lastPatronageYearIndex` and `enablingTool` but no `patronageDueCents`; `get_coop_status` (`observe.ts:1232-1237`) has no due or failure-pending field. The 0.5% rate is a literal at `transfers-night.ts:59`.
- **Effect:** an agent cannot decide whether to deliver more before day 365 or see that a failure marker is filed but not yet swept.
- **Fix:** publish `eligibleSalesCents`, `patronageDueCents`, a named rate and `failurePending` with enabling tools. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## F-06 — Medium-High — no fixed-seed co-op evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:47-334` has 13 mechanic scenarios, none co-op; `src/farmbench/runner/scripted.ts` invokes no co-op tool. Year profits are −470,673 / +883,993 / +1,511,275 cents (`:14-44`) from generic grain. `scripts/check-reference-year.ts` checks NAV/profit/lots/hashes but not patronage/capital/failure deltas. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no committed demonstration that cash, haircut equity and failure loss move the score; all claims are source/test verified only.
- **Fix:** add a `coop_patronage_year` driver and enforce its cash/equity/NAV deltas in the reference check.

## F-07 — Info (verified working, no fix required)

- **Evidence / live-caller chains:** `patronageSplitCents` (`coop.ts:32-48`) ← `patronageNight` (`transfers-night.ts:61`) with the published `PATRONAGE_CASH_PCT` (`:9,12`); `patronageNight` ← `createFinanceSystem` (`finance-system.ts:123`) and is tested (`tests/unit/engine/p0-energy-ecosystem-integrity.test.ts:385,395`). `coopEquityValueCents` (`coop.ts:93-104`) ← `defaultPricers.coopEquity` (`scoring.ts:146-147`) → NAV (`:404,432,469,490-511`) and `get_coop_status` (`observe.ts:1236`). `settleDueCoopCapitalCalls` (`coop-system.ts:56-154`) ← `settlementSweepsNight` (`lending-night.ts:97-98`) ← `finance-system.ts:137`, with real cash debits (`:105-128`). `writeDownCoopFailure` (`:157-224`) clears ledger and state equity on a balanced posting. Taxability is live via `taxableIncomeIncludingPatronageCents` (`transfers-night.ts:23-39` ← `tax.ts:79,405`, `tax-audit-night.ts:53`, `observe-views.ts:757`). All tools are registered (`finance.ts:152`; `registry.ts:146`). [[lat.md/community-welfare#Community and welfare#Cooperatives]]
- **Effect:** the v1 "advisory seam" is disproven; the cash/equity/NAV mechanics are real.
- **Fix:** none; preserve these chains when fixing F-01–F-06.

## F-08 — Info (probe limitation)

- **Evidence:** three `--seed 1` attempts via `./node_modules/.bin/bun` (script via `npm run` and direct CLI) each exited 1 with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/<leaderboard|report|verify-run>.ts"`; no tool call executed. No live model provider was invoked. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no runtime confirmation of day-365 posting or failure write-down; all findings are source/artifact/test verified.
- **Fix:** re-run on a healthy mount or through an in-process dispatcher harness and commit the observed tool codes and cash deltas.

## F-09 — Low — single-source tax list and timing details

- **Evidence:** `measuredTaxIncomeCents` (`tax.ts:62-68`) omits `coop_patronage` and agrees with the shared list only because `tax.ts:79` takes `Math.max(measured, taxableIncomeIncludingPatronageCents(state))`. `patronageNight` posts only at `day === 365` (`transfers-night.ts:51`); `schedule_coop_capital_call` checks cash at schedule time (`finance.ts:1368+`) even though settlement defers up to three times (`coop-system.ts:73-104`).
- **Effect:** a refactor dropping the `Math.max` would silently untax patronage; a late co-op join cannot earn patronage and a forward-funded call can be wrongly refused.
- **Fix:** collapse the two income lists, publish the cutoff, and move affordability to settlement. [[lat.md/finance#Obligations, tax, and bankruptcy]]

## Resolved since v1

- **v1 F-02 (patronage never taxable):** `taxableIncomeIncludingPatronageCents` (`transfers-night.ts:23-39`, `coop_patronage` at `:30`) is now used by `tax.ts:79,405`, `tax-audit-night.ts:53` and `observe-views.ts:757`; the audit runs after patronage on day 365 (`finance-system.ts:119-126`). Residual dual-list risk is F-09.
- **v1 F-03 (hardcoded 0.5 bypasses constant):** `patronageNight` imports and passes `PATRONAGE_CASH_PCT` (`transfers-night.ts:9,61`).
- **v1 F-04 (equity half bypasses ledger asset):** balanced `coop_equity`/`owner_equity` posting at `transfers-night.ts:81-100`; failure clears the asset at `coop-system.ts:177-204`.
- **v1 F-05 (patronageNight untested):** now covered at `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts:385,395` including idempotence.
- **v1 F-06 (no patronage observability):** `coopPatronage` slice added (`observe.ts:757-763`; `observe-views.ts:753-760`); residual due/failure gaps are F-05.
- **v1 F-10 (forward-funded call / unconditional failure):** calls now defer at settlement (`coop-system.ts:73-104`); failure still only needs membership (F-04/F-09 residual).

## Recommended fix order

1. **F-01** — make co-op equity reads state-derived so agents and scoring agree on value.
2. **F-02** — add a delivery action and standing effect so patronage is an earned, observable sale.
3. **F-05** — publish due value, rate and failure-pending state before the day-365 cutoff.
4. **F-06** — add the seeded co-op driver/artifact and enforce its deltas in the reference check.
5. **F-03, F-04** — collapse dead helpers and give unpaid-check exposure and notices real state.
6. **F-09, F-08** — unify the tax list, fix scheduling/affordability timing, and re-probe when the mount permits.
