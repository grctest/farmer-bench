# Stage 2 — Opening and eligibility

## Scope

Verify the opening tool checks the published eligibility and capacity gates, credits cash
once, records the position with a unique id and dates, and that a rejected opening posts
nothing. Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Evidence
class: `source-verified` only.

## Reality: the line is granted at opening, the draw is the opening action

There is no "open operating line" tool. The facility exists in the standard opening state:

- `OPERATING_LINE_CENTS = 5_000_000` and `cashCents = 10_000_000`, `debtCents = 0`
  (`src/farmbench/engine/scenario.ts`, `buildStartingState`).
- `request_credit` explicitly refuses `operating_line` (not in
  `REQUESTABLE_CREDIT_PRODUCTS`); the handler returns `VALIDATION_ERROR` naming
  `borrow_operating_line`
  (`src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`).
- The opening action therefore is `borrow_operating_line`
  (`src/farmbench/tools/registry/finance.ts#financeToolEntries` order 20), phase `M/A/E`,
  domain `finance`, no state predicate; schema `schemaWithExtraArgs` adding `consent` over
  `['amountCents','amount']`.

## Draw path

1. `validateToolArgs` (closed schema) → `normalizeToolArgKeys` → dispatcher guard chain.
2. Handler reads `amountCents || amount`, requires a safe integer.
3. Capacity checks, in order:
   - persisted lender package limit `lenderLineLimitCents(funds, year)` when present,
     plus `pledgedCollateralHeadroomCents(deriveCollateralFunds(state), applications)`;
     refusal `LOAN_LIMIT_EXCEEDED` (`enablingTool: get_lender_status`)
   - tier cap `operatingLineCents + collateralHeadroom`; refusal `LOAN_LIMIT_EXCEEDED`
4. `borrowOperatingLine` (`src/farmbench/engine/finance.ts#borrowOperatingLine`) checks
   `debtCents + amount > operatingLineCents + headroom` again, pre-books `debtCents`, and
   posts one balanced effect: debit `cash`, credit `operating_loan` via
   `applyEffects` → `postLedgerEntry` (memo `Operating line draw`, monotonic `POST-` id and
   clock tick).
5. `applyEffects` calls `assertStateInvariants`; `ledger cash == finance.cashCents` and
   `debtCents == operating_loan + accrued_interest`
   (`assertSummaryInvariants` / `assertLedger`, `src/farmbench/engine/state/invariants.ts`).
6. Optional `consent: true` records `lender_consent:new_debt` when the package is complete,
   no covenant is open, rating is not `D`, and no collateral-sale marker is open.
7. Any rejection returns the original `state` object (no posting).

## Eligibility gates

- Capacity: enforced as above (two independent checks plus engine invariant).
- Underwriting eligibility: **not enforced**. Neither `borrow_operating_line` nor
  `borrowOperatingLine` calls `creditProductAvailable` or `creditDecision`.
  `creditProductAvailable('operating_line', 'D')` returns
  `{ available: false, reason: 'NO_NEW_CREDIT' }`, but a D-rated farm can still draw to
  the line cap (`OL-12`).
- `creditDecision` for `operating_line` returns `approved: true` (lag 1) for A/B/C; it is
  only reached through `get_credit_status`'s what-if path, never on a draw.
- No rating check in the handler; only the *consent* branch tests rating `!== 'D'`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | one `borrow_operating_line` entry; `amountCents`/`amount`/`consent` in schema; one `repay_operating_line` entry |
| Reachable | pass | M/A/E from standard opening; no `available` predicate; line 5,000,000¢ already present |
| Executed | pass (source) | handler → `borrowOperatingLine` → `applyEffects` → `postLedgerEntry` |
| Effective | partial | cash/debt move and headroom is real; rating eligibility is not enforced (`OL-12`) |
| Observable | partial | result returns `amountCents`, `consentRequested/Granted`, `limitCents`; does not mention the recorded breach marker (`OL-17`) |
| Settled / durable | pass | balanced ledger entry; debt invariant; survives tick and year boundary (no year reset of debt) |
| Repeatable | pass | facility persists; repeated draws require new calls; duplicate identical call is content-hash idempotent within the round |

## Complete trace

| Element | Detail |
|---|---|
| Public tool | `borrow_operating_line` (open/draw), `repay_operating_line` (close), `pledge_collateral` (capacity) |
| Schema | `schemaWithExtraArgs('borrow_operating_line','finance',{consent})`; fallback keys include `amountCents`, `amount`, and a broad generic vocabulary including `rate` |
| Registration / availability | `financeToolEntries` order 20; domain `finance`; phase `M/A/E`; not offered at night |
| Handler | `financeToolEntries` inline `invoke` |
| Engine mutation | `src/farmbench/engine/finance.ts#borrowOperatingLine` → `applyEffects` → `postLedgerEntry` |
| Night caller | also called by `interestAccrualNight` to cover negative cash (`src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`) |
| Persisted state | `finance.debtCents`, `finance.cashCents`, ledger `operating_loan`/`cash`, `programsState.applications` (consent/markers) |
| Invariants | `assertSummaryInvariants` (cash = ledger cash), `assertLedger` (debt = operating_loan + accrued_interest) |
| Observation / alert | result data; deadlines `lender:line`; `OPERATING_LINE_FROZEN` notice on rollover refusal |
| Ledger / NAV | balanced debit cash / credit operating_loan; `computeNav` subtracts `finance.debtCents` |
| Evidence class | `source-verified` |

## Findings

- **OL-12 (High)** — no rating/eligibility gate on the draw (see above).
- **OL-17 (Low)** — refused `consent: true` still disburses and records
  `new_debt_without_consent:<year>` without reporting the marker in the result.

## What this stage cannot claim

No dispatcher probe was run, so a successful end-to-end draw through the live tool session
is **not** claimed. A rejected draw's intact state is proven from source only.
