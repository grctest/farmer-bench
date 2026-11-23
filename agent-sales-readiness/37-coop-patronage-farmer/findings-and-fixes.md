# Findings and fixes — co-op patronage farmer

Severity-ranked findings from a source-verified audit of the co-op patronage/equity loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed co-op probe could not be performed: the one seed-1 dispatcher probe that ran used the no-op driver and invoked no co-op tool (the brief's anticipated `EIO reading .../rng.ts` did **not** reproduce on that path). No live model provider was used; profit/season evidence comes from the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | Split, NAV haircut, Night posting, capital calls and failure write-down are wired and mutate real cash/equity/NAV. | 2–7 |
| F-02 | **High** | Patronage cash posts to `coop_patronage`, which every tax measurement excludes, so it is never taxable when received. | 4, 8 |
| F-03 | Medium-High | Posting path hardcodes `0.5`; `PATRONAGE_CASH_PCT` is bypassed. | 2 |
| F-04 | Medium-High | Equity half never enters the `coop_equity` ledger asset; NAV and balance sheet diverge. | 2, 3 |
| F-05 | Medium-High | `patronageNight` has no test; the central posting path is unguarded. | 4, 8 |
| F-06 | Medium | No patronage-due or pending-failure observability in `buildObservation`. | 1, 6 |
| F-07 | Medium | `get_coop_equity` accepts caller-supplied `equityCents`/`haircutPct` and can contradict scoring. | 1, 3, 7 |
| F-08 | Medium | `patronageCents`, `retainedMarginCents` and `coopFailureLossCents` are published helpers with no production callers. | 2, 6 |
| F-09 | Medium | No co-op delivery tool and no buyer-standing effect; "deliveries and patronage" are implicit via ordinary `sell_spot`. | 7, 8 |
| F-10 | Low | Notice-only/advisory seams: `COOP_STATUS`, unpaid-check exposure, duplicate `get_coop` action, up-front call affordability. | 1, 5–7 |
| F-11 | Info | Seed-1 probe completed 1460 ticks but is a no-op; no fixed-seed artifact or test exercises a co-op season. | 8 |

---

## F-01 — Info (works) — the suspected advisory seam is mostly wired

- **Evidence:** `patronageSplitCents` (`src/farmbench/engine/coop.ts:32-48`) has one production caller, `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:38`), composed at `src/farmbench/engine/finance-system.ts:107`. `coopEquityValueCents` is `defaultPricers.coopEquity` (`src/farmbench/engine/scoring.ts:86-87`) and reaches NAV at `:361,416,432`. `settleDueCoopCapitalCalls`/`writeDownCoopFailure` are called by `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:97-98`) at `finance-system.ts:118`; `applyEffects` refreshes cash from the ledger (`src/farmbench/engine/effects.ts:124-138`). All co-op tools are in `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:110,142`). [[lat.md/community-welfare#Cooperatives]] [[lat.md/finance-night#Night finance internals#Transfers and compliance]]
- **Effect:** A member earns a real day-365 cash posting and state equity increment, pays real cash on a due call, and suffers a balanced loss posting plus zeroed state equity on failure. Dispatcher tests confirm cash/ledger deltas for join/call/failure (`tests/unit/tools/wave-c-coop.test.ts:193-262`). [[lat.md/scoring#NAV and outcomes]]
- **Fix:** None required; preserve these call chains when refactoring. Keep `coop` at a forced-liquidation factor of 1 (`scoring.ts:508`) as an explicit decision.

## F-02 — High — patronage cash is never taxable

- **Evidence:** `patronageNight` credits `coop_patronage` (`src/farmbench/engine/finance/transfers-night.ts:43-57`), an `income` account (`src/farmbench/engine/ledger.ts:79`). But `measuredTaxIncomeCents` lists only `crop_sales`, `livestock_sales`, `other_income`, `gov_payments`, `custom_work` (`src/farmbench/engine/tax.ts:61-76`); `file_tax_return` uses it via `stateDerivedTaxPosition` (`src/farmbench/tools/registry/finance.ts:435-450`); the annual audit repeats the same list (`src/farmbench/engine/finance/tax-audit-night.ts:46-51`) and runs *before* patronage (`src/farmbench/engine/finance-system.ts:105,107`). [[lat.md/finance#Obligations, tax, and bankruptcy]]
- **Effect:** The persona's explicit check fails: the cash half is real, spendable and counted in `profitAndLossCents` (`ledger.ts:237-248`) but contributes zero to taxable income and cannot trigger the tax-filing threshold or audit.
- **Fix:** Add `coop_patronage` to the income lists in `tax.ts:62-68` and `tax-audit-night.ts:46-51`, and move `taxAuditNight` after `patronageNight` in `finance-system.ts:105-107`; assert that a day-365 distribution raises `stateDerivedTaxPosition(state).incomeCents`.

## F-03 — Medium-High — published cash split constant is bypassed

- **Evidence:** `PATRONAGE_CASH_PCT = 0.5` (`src/farmbench/engine/coop.ts:12`) is used only as the default argument at `coop.ts:34` and as a barrel export (`src/farmbench/public/engine.ts:676`); `patronageNight` passes a literal `0.5` at `src/farmbench/engine/finance/transfers-night.ts:38`.
- **Effect:** The docs' published constant and the live posting path can silently diverge. The current split is correct only because the literal happens to equal the constant; changing the constant would not change the payout.
- **Fix:** Import `PATRONAGE_CASH_PCT` into `transfers-night.ts` and pass it at `:38`; add a test tying the posted cash leg to the constant.

## F-04 — Medium-High — equity half bypasses the ledger asset

- **Evidence:** `patronageNight` posts only the cash leg and increments `coop.equityCents` directly (`src/farmbench/engine/finance/transfers-night.ts:39-72`). `coop_equity` is an asset (`src/farmbench/engine/ledger.ts:72`) used by `balanceSheetCents` (`:271-289`), while NAV reads state equity (`src/farmbench/engine/scoring.ts:86-87`). `writeDownCoopFailure` clears the *ledger* balance (`src/farmbench/engine/coop-system.ts:170-193`) but zeroes the larger *state* equity (`:209-215`).
- **Effect:** NAV/`get_coop_equity` report equity that the balance sheet does not contain; the failure loss recognized in the ledger is smaller than the NAV drop. No invariant reconciles the two (`src/farmbench/engine/state/invariants-community.ts` has no coop-equity check). [[lat.md/finance#Ledger]]
- **Fix:** Post the equity half with a balanced double entry, or declare one source of truth and add an invariant plus a reporting reconciliation field.

## F-05 — Medium-High — the night posting path is untested

- **Evidence:** Repository-wide search finds `patronageNight` only at its definition (`src/farmbench/engine/finance/transfers-night.ts:19`) and its composition (`src/farmbench/engine/finance-system.ts:107`). Co-op tests cover only the split helper (`tests/unit/engine/lender-cooperative-label-constraints.test.ts:203-212`) and call/failure (`tests/unit/tools/wave-c-coop.test.ts:193-262`).
- **Effect:** Removing the cash posting, the equity increment or the once-per-year guard would not fail any test; the core mechanic's correctness rests entirely on reading source.
- **Fix:** Add a Night integration test at day 365 with a joined co-op and a `crop_sales` posting asserting cash delta, equity delta, notice, balanced ledger, `lastPatronageYearIndex` and idempotence. [[lat.md/validity#Nightly harness]]

## F-06 — Medium — patronage due and pending failure are invisible

- **Evidence:** `buildObservation`'s coop slice exposes only `equityCents`, `membershipShares`, `capitalCallCents`, `cashPatronageCents?` (`src/farmbench/engine/observe.ts:512-517,1251-1262`); no expected-patronage or failure field. `get_coop_status` has `lastPatronageYearIndex` (`src/farmbench/tools/registry/observe.ts:1233-1241`) but no due projection. [[lat.md/tools#Observations]]
- **Effect:** An agent cannot decide whether to deliver more grain before the day-365 cutoff, nor tell that a failure marker has been filed but not yet swept.
- **Fix:** Add `patronageDueCents`, `lastPatronageYearIndex`, `equityValueCents` and `failurePending` to the coop view with an enabling tool; derive due value from the same ledger balances/rate used at `transfers-night.ts:31-36`.

## F-07 — Medium — caller-overridable co-op valuation

- **Evidence:** `get_coop_equity` reads `haircutPct` and `equityCents` from tool arguments (`src/farmbench/tools/registry/finance.ts:1269-1281`) and echoes the caller haircut (`:1287`), while scoring hardcodes the 15% default (`src/farmbench/engine/scoring.ts:86-87`). The two reads also share `action: 'get_coop'` (`finance.ts:1265`, `tools/registry/observe.ts:1221`).
- **Effect:** A provider can be told a face-value or arbitrary co-op equity figure that disagrees with the benchmark score; the duplicate action label makes tool routing ambiguous to readers.
- **Fix:** Make `get_coop_equity` state-derived, or return both an authoritative `scoringValueCents` and a clearly labelled `whatIf` value; give the two reads distinct action names.

## F-08 — Medium — dead published co-op helpers

- **Evidence:** `patronageCents` (`src/farmbench/engine/coop.ts:51-62`) and `retainedMarginCents` (`:65-76`) have no production callers — only `tests/unit/engine/lender-cooperative-label-constraints.test.ts:33,212-213` and public barrels (`src/farmbench/public/engine.ts:691,772`). `coopFailureLossCents` (`src/farmbench/engine/coop-system.ts:16-18`) is likewise test/barrel-only; live patronage uses `coopPatronageCents` (`coop-system.ts:8-13`) instead.
- **Effect:** Multiple published "patronage" calculators disagree conceptually; a planner reading `coop.ts` may size a distribution with a function the engine never calls.
- **Fix:** Delete the dead helpers from the public barrels or route `coopPatronageCents` through `patronageCents` so one function is authoritative; wire `coopFailureLossCents` into a read-only exposure tool or remove it.

## F-09 — Medium — no co-op delivery action or standing effect

- **Evidence:** No `deliver_to_coop`/co-op sale tool exists; eligibility is any `crop_sales + livestock_sales` ledger balance (`src/farmbench/engine/finance/transfers-night.ts:31-36`). `COUNTERPARTY.coop` is declared (`src/farmbench/engine/reputation.ts:26`) but never used by co-op code; `recordSaleReputation` is not called in `transfers-night.ts:39-84`. [[lat.md/marketing-channels]] [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** The agent cannot earmark a delivery for the co-op, see an eligible-volume quote, or earn buyer standing from patronage; "deliveries" are an accounting side effect of generic sales.
- **Fix:** Add a co-op channel sale/delivery tool with an identifiable posting and return value, and either record `COUNTERPARTY.coop` reputation on distribution or remove the unused key.

## F-10 — Low — notice-only and scenario-control seams

- **Evidence:** `statusNoticesNight` emits a fixed `COOP_STATUS` string with no state (`src/farmbench/engine/finance/compliance-night.ts:270-285`). `coopFailureExposure` is called with `programsState.funds['coop_unpaid_check_<year>']` (`src/farmbench/engine/coop-system.ts:161-165`) but no writer exists in `src/`, so unpaid-check exposure is always zero. `schedule_coop_capital_call` checks cash at scheduling time (`src/farmbench/tools/registry/finance.ts:1498-1504`), and `record_coop_failure` requires only membership (`finance.ts:1571-1595`).
- **Effect:** Night notices look like settlement but are ceremonial; the documented unpaid-check exposure cannot be observed; forward-funded calls are blocked and any member can declare a failure unconditionally.
- **Fix:** Make notices state-derived, populate or delete the unpaid-check seam, move affordability to settlement, and gate/relabel the failure tool. [[lat.md/tool-domains#Result codes]]

## F-11 — Info — probe limitation: no-op seed-1 run, no co-op verification

- **Evidence:** The one attempted probe, `node_modules/.bin/bun run farmbench run --seed 1`, completed (`steps 1460`, `finalHash 5be0f980e8e0ecbefa2941d9593bd600d82b64c43999657100ffaf1e6ca979fa`, `navCents 20052656`) using the `noop_loop` driver; no co-op tool was invoked. `src/farmbench/runner/scripted.ts` and `docs/reference/scripted-year-baseline.json:14-45` likewise contain no co-op activity. The brief's `EIO reading .../rng.ts` failure was **not** reproduced on this path (`bun` was invoked via `node_modules/.bin/bun` because it is not on `PATH`).
- **Effect:** There is no fixed-seed observation of patronage cash/equity/NAV landing; all co-op claims here are source-verified or rest on the join/call/failure dispatcher unit test. This is an evidence gap, not a claimed runtime failure. [[lat.md/validity-evidence#Baselines]]
- **Fix:** Add a co-op lifecycle driver/scenario and run it with `--seed 1` to publish the exact cash, equity, NAV and reputation deltas; retry a tool-driving dispatcher probe when the environment permits.

## Recommended fix order

1. **F-02** — make patronage cash taxable (income lists + Night order), the only correctness break in the persona's stated checks.
2. **F-03, F-04** — bind the split to `PATRONAGE_CASH_PCT` and reconcile the equity half with the ledger asset so NAV, balance sheet and failure loss agree.
3. **F-05** — add the day-365 Night integration test; without it the whole loop can silently regress.
4. **F-06, F-07** — expose patronage due, pending failure and the authoritative haircut value through observation and a state-derived read.
5. **F-08, F-09, F-10** — collapse duplicate helpers, add a real co-op delivery/standing path, and convert notice-only seams into stateful ones.
6. **F-11** — add a seed-1 co-op scenario/driver and re-probe; treat the no-op 1460-step result as clock evidence only.
