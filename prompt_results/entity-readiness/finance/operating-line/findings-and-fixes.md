# Findings and fixes

Re-derived 2026-12-29 from current source for
`prompts/plan-prompt/finance-01-operating-line.md`. Seed `1`, ruleset `realism_v1`,
opening `standard`, horizon 365 days. Evidence class for every finding:
`source-verified` only (no runtime probe).

Prior resolved items re-checked: `OL-01` (get_credit_status what-if gating and
`ignoredArgs` echo — present), `OL-03` (fractional draw returns `VALIDATION_ERROR` —
present), `OL-04` (`LEAD_TIME_EXCEEDS_HORIZON` before guarantee fee — present on
`request_credit`'), `TL-06` (one refinance per loan — present), `OL-02/TL-02`
(`lenderStandingTermFactor` applied in `operatingLineRateBps` and `issueTermLoan` —
present, but see `OL-11`). `OL-05` (no seed-1 interest evidence) remains open.

| ID | Rank | Summary |
|---|---|---|
| OL-11 | High | Charged operating-line rate clamped to a constant 875 bps; rating/step-up/package/standing pricing inert |
| OL-12 | High | `borrow_operating_line` never enforces the published rating/eligibility gate (`D` can draw) |
| OL-13 | Medium | `get_credit_status` never evaluates `operating_line` as a product; wrong enabling tool; line deadlines omitted from `nextDue` |
| OL-14 | Medium | Caller economics keys accepted by closed schema and silently ignored (no `ignoredArgs`) |
| OL-15 | Medium | `repay_operating_line` insufficient-cash/no-debt refusal is a generic `INVALID_AMOUNT` |
| OL-16 | Low | Observation `lender` block (due day, days remaining, pledge status) is absent for a plain line borrower; headroom is available via `cashFlow.lineHeadroomCents` |
| OL-17 | Low | Refused `consent: true` still disburses and records a covenant marker without saying so |
| OL-18 | Low | Persisted limit + collateral headroom double-counts pledged collateral in the borrowing base |
| OL-19 | Low | Multiple inconsistent rate readouts (`get_credit_status.rateBps`, `whatIf` rate) |

## OL-11 — High: effective rate is constant 875 bps

**Location** `src/farmbench/engine/finance/lending-night.ts#operatingLineRateBps`;
constant `CALIBRATED_LENDERS.commercialOperating` in
`src/farmbench/engine/calibrated-finance.ts` (`minRatePct: 7.75`, `maxRatePct: 8.75`).

**Finding** `operatingLineRateBps` computes
`DEFAULT_PRIME_PCT + (ratingSpread + stepUpPts + packageSpread) * standingFactor` then
clamps into `[7.75, 8.75]`. The smallest pre-clamp value is
`8.0 + 2.5 * 0.9 = 10.25`, so every state clamps to 8.75% (875 bps). Rating, covenant
step-up, package spread and reputation cannot change charged interest.

**Fix** Recalibrate the band or move the spread outside it, e.g. define the commercial
operating band over prime + spread (or set `maxRatePct` to cover the intended range,
such as `minRatePct 8.0, maxRatePct 16.0`), or scale the effective spread into the
0–0.75 pt band rather than clamping the all-in rate. Add a unit test asserting at least
two ratings/standing scores produce different bps.

**Regression scenarios**

- Positive: build state with rating `A` and lender score 100, draw 1,000,000¢; expect
  `operatingLineRateBps` below the rating-`C`/score-0 value, and the Night accrual to
  match the derived rate.
- Negative: assert the band clamp only binds at the configured extreme, not for every
  input; assert `get_credit_status.lineRateBps === operatingLineRateBps(state)`.

## OL-12 — High: no eligibility gate on the line draw

**Location** `src/farmbench/tools/registry/finance.ts#financeToolEntries`
(`borrow_operating_line` handler), `src/farmbench/engine/finance.ts#borrowOperatingLine`.

**Finding** The draw checks capacity only. `creditProductAvailable('operating_line','D')`
returns `{available:false, reason:'NO_NEW_CREDIT'}`, and `creditDecision` is never
called, so a `D`-rated farm after a default can still draw to its line limit.

**Fix** In the `borrow_operating_line` handler, before capacity checks, evaluate
`creditProductAvailable('operating_line', creditRatingFromApplications(applications))`
and refuse with a specific code (e.g. `NO_NEW_CREDIT`) carrying `enablingTool:
get_credit_status` and the current rating. Alternatively add the same rating gate to
`borrowOperatingLine` so night auto-draws also respect it (and document that auto-draw is
bound to the rating). Do not touch state on refusal.

**Regression scenarios**

- Negative: set `credit_rating:D` in `programsState.applications`; call
  `borrow_operating_line` with 100,000¢; expect rejection and identical state.
- Positive: rating `C` with clean record draws successfully; package limits still apply.

## OL-13 — Medium: `get_credit_status` mis-targets the operating line

**Location** `src/farmbench/tools/registry/finance.ts#financeToolEntries`
(`get_credit_status`, ~lines 1528–1550).

**Finding** `authoritativeProduct` is `equipment_term` (or `government_direct` when a
commercial denial is on record). `availabilityReason`/`decision`/`availability` therefore
describe another product, and `enablingTool: 'request_credit'` refuses `operating_line`.
`nextDue` uses `upcomingObligationItems(state, 30)`, which omits `line_due` and
`covenant_check` (those live in `upcomingNamedDeadlines`).

**Fix** Add an `operatingLineAvailability` block computed from
`creditProductAvailable('operating_line', authoritativeRating, prerequisites)` (or the
rating gate added for OL-12), and set the line-specific `enablingTool` to
`borrow_operating_line` when the requested product is the line or when the line is the
subject. Derive `nextDue` from `upcomingNamedDeadlines` plus `upcomingObligationItems`, so
the earliest of the two is published.

**Regression scenarios**

- Positive: day 1 with debt/line present → `nextDue` names `line_due` at day 275 (or the
  earliest obligation if sooner); `operatingLine.enablingTool` is `borrow_operating_line`.
- Negative: with `credit_rating:D`, the line availability block reports
  `available:false` with reason `NO_NEW_CREDIT` while the equipment product status is not
  conflated.

## OL-14 — Medium: caller economics accepted and silently ignored

**Location** `src/farmbench/tools/registry/finance.ts#financeToolEntries`
(`borrow_operating_line`, `repay_operating_line`), and
`src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`
(`file_lender_package`).

**Finding** The closed schemas include a broad generic vocabulary: `borrow_operating_line`
accepts `rate` and the handler ignores it with no `ignoredArgs` echo; `file_lender_package`
declares `rating`, `primePct`, `cashFlowProjectionFiled`, `farmPlanFiled`, `newStorage`,
`promotionalRateOffered`, `downPaymentPct`, `guaranteePct` (from
`TOOL_ARG_KEYS_BY_NAME`) and reads none of them, again with no echo. Callers can believe
they set the rate or filed a document.

**Fix** Either remove these keys from the declared schema for those tools, or collect
them in `ignoredArgs` and return them in `data` (the pattern `get_credit_status` uses).
For `file_lender_package`, keep only `documents` + `projectionArtifactId` and echo any
supplied rating/rate/filing-flags as `ignoredArgs`.

**Regression scenarios**

- Positive: call `borrow_operating_line` with `{ amountCents: 100_000, rate: 720 }` →
  response echoes `ignoredArgs: ['rate']` and the charged rate is unchanged from state.
- Negative: schema parity test rejects undeclared `rate` for `borrow_operating_line` if
  the removal route is chosen.

## OL-15 — Medium: repayment shortfall not actionable

**Location** `src/farmbench/tools/registry/finance.ts#financeToolEntries`
(`repay_operating_line` handler, ~lines 565–585).

**Finding** When `repayOperatingLine` pays nothing (no debt or zero cash), the handler
returns `code: 'INVALID_AMOUNT'` with a message and `paidCents: 0`, but no
`INSUFFICIENT_FUNDS` code, no shortfall (unlike `repay_term_loan`'s
`INSUFFICIENT_FUNDS` + `enablingTool: borrow_operating_line`). A partial payment returns
`OK` with no explicit "partial" flag.

**Fix** Distinguish no-debt (`NOTHING_TO_REPAY`) from cash shortfall
(`INSUFFICIENT_FUNDS` with `cashCents`, `requiredCents`, `shortfallCents`, and
`enablingTool: sell_spot` — never `borrow_operating_line`, which raises the payoff).
Include `partial: paidCents < amount` when the payment is capped.

**Regression scenarios**

- Negative: zero cash + line debt → `INSUFFICIENT_FUNDS` with shortfall, state equal.
- Positive: cash 50% of debt → `OK` with `paidCents` equal to cash and `partial: true`.

## OL-16 — Low: observation `lender` block omits due-day fields for a plain borrower

**Location** `src/farmbench/engine/observe.ts#lenderObservation` (returns `undefined` when
`collateralIds.length === 0 && breaches.length === 0 && defaultedLoanId == null`).

**Finding** A farm with operating-line debt but no pledge, breach or default gets no
`lender` block, so `operatingLineDueDay`, `operatingLineDaysRemaining`, `pledgedCollateral`
and `enforcementActive` are omitted. Headroom is still published in
`cashFlow.lineHeadroomCents` (computed in `observe-views.ts` from the same persisted limit
+ headroom), and the due-day surfaces in `deadlines` (`lender:line`) once it is inside the
60-day horizon. The friction is limited to the always-present lender summary.

**Fix** Return a minimal `lender` observation whenever `finance.debtCents > 0 ||
finance.operatingLineCents > 0`, or publish `operatingLineDueDay`/`DaysRemaining` beside
`finance.operatingLineCents`.

**Regression scenarios**

- Positive: standard opening with debt 100,000¢ → observation `lender.operatingLineDueDay
  === 275` and `cashFlow.lineHeadroomCents === 4,900,000` (both fields present).
- Negative: a farm with zero line and zero debt keeps the pre-change observation hash
  (if the gate is chosen accordingly).

## OL-17 — Low: refused consent disburses and books a marker silently

**Location** `src/farmbench/tools/registry/finance.ts#financeToolEntries`
(`borrow_operating_line`, consent branch).

**Finding** With `consent: true` and unmet conditions, the handler still calls
`borrowOperatingLine` and records `new_debt_without_consent:<year>`. The result exposes
`consentRequested`/`consentGranted:false` but not the recorded covenant marker.

**Fix** Add `covenantBreachRecorded: true` and `enablingTool: get_lender_status` (or
`file_lender_package`, whichever resolves the condition) to the result; alternatively
refuse the draw when consent is requested and not granted (return state unchanged), which
changes the current economic meaning — pick one and document it.

**Regression scenarios**

- Negative path if refusing: `consent: true` on an incomplete package → refusal, no
  posting, no marker.
- Positive echo path: if disbursing remains allowed, the result names the marker.

## OL-18 — Low: collateral headroom double-counts a filed borrowing base

**Location** `src/farmbench/tools/registry/finance.ts#financeToolEntries`
(`borrow_operating_line` handler: `effectiveLimitCents = limitCents + collateralHeadroomCents`).

**Finding** When a package is filed, `lenderLineLimitCents` was computed by
`operatingLineLimit` as `min(tierCap, borrowingBase)*…`. `borrowingBase` already counts the
pledged collateral (via `eligibleCollateralFromState`). Adding
`pledgedCollateralHeadroomCents` (60% of the same pledged collateral) counts it again.
Example: tier cap 5,000,000¢, base 600,000¢ → persisted limit 600,000; headroom 600,000
→ effective ceiling 1,200,000¢ (2× the base).

**Fix** Add the headroom only above the amount not already counted, e.g.
`effectiveLimit = Math.max(limitCents, Math.min(tierCap, base + headroom))` or
`limitCents + max(0, headroom - base)`, and align the Night auto-draw check.

**Regression scenarios**

- Positive: package filed with base 600,000¢ and pledge value 1,000,000¢ → effective
  ceiling reflects base once plus only the uncounted headroom.
- Negative: no package filed → ceiling remains `tierCap + headroom` (unchanged).

## OL-19 — Low: inconsistent rate readouts

**Location** `src/farmbench/tools/registry/finance.ts#financeToolEntries`
(`get_credit_status` `rateBps`, `get_lender_status` what-if branch).

**Finding** `get_credit_status.rateBps` is `creditRateBps(authoritativeProduct, …)` (e.g.
1200 bps for B/equipment) while `lineRateBps` is `operatingLineRateBps` (875).
`get_lender_status.whatIf.hypothetical.rateBps` uses the unbanded, unstanding
`creditRateBps('operating_line', rating, DEFAULT_PRIME_PCT)` (e.g. 1050 for A), which
cannot equal the charged rate.

**Fix** Make `get_lender_status` what-if call `operatingLineRateBps` with a temporary
hypothetical state, or expose `bandedRateBps` explicitly; label `get_credit_status.rateBps`
as the product/underwriting rate (e.g. rename to `productRateBps`) and return the line rate
only where the subject is the line.

**Regression scenarios**

- Positive: what-if rating `A` hypothetical rate equals the actual
  `operatingLineRateBps` for the same inputs after OL-11 fix.
- Negative: a readout test asserts every published "rate" field for the line equals
  `operatingLineRateBps(state)`.

## Not-open / verified items

- `OL-01` — `get_credit_status` gates caller overrides under `whatIf` and echoes them in
  `ignoredArgs`: verified.
- `OL-02/TL-02` — `lenderStandingTermFactor` is called in `operatingLineRateBps` and
  `issueTermLoan`: verified, but see `OL-11`.
- `OL-03` — fractional `borrow_operating_line` amount returns `VALIDATION_ERROR`:
  verified.
- `OL-04` — `request_credit` rejects a disbursement past the horizon with
  `LEAD_TIME_EXCEEDS_HORIZON` before any fee: verified.
- `TL-06` — `refinance_loan` refuses a second refinance: verified in source
  (`refinance_loan` handler; not re-audited here).
- `OL-05` — no seed-1 entity-specific interest evidence: remains open; no probe run.

## Implementation status

Implemented 2026-12-29 against the current tree; all nine findings are fixed at the root
cause and covered by `tests/unit/entity-readiness/finance-operating-line.test.ts` (17
tests, all passing). Commands run are recorded in [verification.md](verification.md).

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| OL-11 | High | Implemented and verified | `src/farmbench/engine/finance/lending-night.ts#operatingLineRateBps` | `OL-11 …` tests: A 831 < B 850 < C 875 bps, inside `[775, 875]`; a step-up raises the rate above the band |
| OL-12 | High | Implemented and verified | `src/farmbench/tools/registry/finance.ts` (`borrow_operating_line` invoke) | `OL-12 …`: D-rated draw returns `NO_NEW_CREDIT` with `enablingTool: get_credit_status` and the identical state; C-rated draw still succeeds |
| OL-13 | Medium | Implemented and verified | `finance.ts#financeToolEntries` (`get_credit_status`), new `earliestUpcomingDue` | `OL-13 …`: `operatingLineAvailability` published with `enablingTool: borrow_operating_line`; D rating reports `NO_NEW_CREDIT`; `nextDue` returns `lender:line` at day 275 |
| OL-14 | Medium | Implemented and verified | `finance.ts` (`borrow_operating_line`, `repay_operating_line`), `src/farmbench/tools/registry/finance-credit.ts` (`file_lender_package`), new `ignoredArgKeys` | `OL-14 …`: `borrow_operating_line` echoes `ignoredArgs: ['animalId']`; `file_lender_package` echoes `rating` |
| OL-15 | Medium | Implemented and verified | `finance.ts` (`repay_operating_line`), `src/farmbench/tools/tool-codes.ts` (`NOTHING_TO_REPAY`) | `OL-15 …`: no debt → `NOTHING_TO_REPAY`; zero cash → `INSUFFICIENT_FUNDS` with `shortfallCents`, `cashCents`, `enablingTool: sell_spot`; capped payment → `partial: true` |
| OL-16 | Low | Implemented and verified | `src/farmbench/engine/observe.ts#lenderObservation` | `OL-16 …`: a drawn borrower sees `operatingLineDueDay: 275` and `operatingLineDaysRemaining: 274`; an unfunded farm keeps the block absent |
| OL-17 | Low | Implemented and verified | `finance.ts` (`borrow_operating_line` consent branch) | `OL-17 …`: refused consent returns `covenantBreachRecorded: true`, `covenantMarker: new_debt_without_consent:<year>`, `enablingTool: get_lender_status` |
| OL-18 | Low | Implemented and verified | `src/farmbench/engine/lender.ts#uncountedCollateralHeadroomCents` + `operatingLineDrawCeilingCents`, `finance.ts` borrow handler, `lending-night.ts#interestAccrualNight` | `OL-18 …`: a package limit derived from a non-empty base no longer adds the same pledge again (draw of the full 600,000¢ succeeds) |
| OL-19 | Low | Implemented and verified | `finance.ts` (`get_lender_status`, `get_credit_status`) + `operatingLineRateBps` rating override | `OL-19 …`: recorded and what-if line rates both equal `operatingLineRateBps`, and the hypothetical A rate equals `operatingLineRateBps(state, clock, 'A')` |

### Intentional behaviour changes

- **OL-11** — the charged rate is no longer pinned at the band ceiling. The rating and
  package spread is now fitted across the band's headroom above prime
  (`prime + spread × (maxRatePct − prime) / creditRateSpreadPct('C')`), then the covenant
  step-up is added above the band up to `crisisMaxRatePct`. Ratings A/B/C pay 831/850/875
  bps on the standard opening instead of a flat 875.
- **OL-12** — draws are gated by `creditProductAvailable('operating_line', rating)`. Night
  automatic negative-cash coverage is a settlement sweep, not a new loan request and keeps
  its own covenant-default gate.
- **OL-15** — a repayment that pays nothing is no longer `INVALID_AMOUNT`; it is
  `NOTHING_TO_REPAY` (no debt) or `INSUFFICIENT_FUNDS` (cash shortfall).
- **OL-16** — the `lender` observation block is published whenever the farm carries debt
  (`finance.debtCents > 0`), not only after a pledge, breach or default. Debt-free states
  keep the previous observation shape.
- **OL-19** — `get_lender_status` what-if now prices the hypothetical with the charged
  formula, and `get_credit_status` adds `productRateBps` so `rateBps` is no longer
  ambiguous. `tests/credit-authority.test.ts` was updated to the new contract.

### Artifacts not regenerated

No golden/reference hash artifact was recomputed. The observation shape changes only for
debt-carrying states (`OL-16`); `buildObservation` is not part of the state hash, so the
golden state hashes are unaffected. If any committed observation fixture is re-diffed, it
will show the newly published `lender` block for borrowings.

### Verification

- `bun test tests/unit/entity-readiness/finance-operating-line.test.ts` — 17 pass, 0 fail.
- `bun test tests/credit-authority.test.ts` — 21 pass, 0 fail (updated line-rate contract).
- `bun test tests/unit/backlog-agent2.test.ts` — 25 pass, 0 fail.
- `bun test tests/collateral-receipt.test.ts tests/warehouse-receipt-implementation.test.ts` — 20 pass, 0 fail.
- `bun test tests/unit/agent-readiness-v6-liquidity-manager-farmer.test.ts` — 17 pass, 0 fail.
- `bun test tests/unit/agent-readiness-v6-lender-covenant-collateral-farmer.test.ts` — 22 pass, 0 fail.
- Scoped `tsc --noEmit` over the touched files — clean.
- `bunx biome check` on the touched files — no errors (two pre-existing warnings in
  `observe.ts` and `lender.ts`).

`OL-05` remains an evidence note only: no fixed-seed 365-day run was executed in this
pass, so no terminal-state or annual-interest artifact is claimed.
