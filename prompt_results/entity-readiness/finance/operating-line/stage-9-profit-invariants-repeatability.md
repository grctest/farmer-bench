# Stage 9 — Profit, invariants and repeatability

Persona: seed `1` · ruleset `realism_v1` · standard opening · 365-day horizon (1,460 ticks). Runtime **not re-probed**: no fixed-seed run was executed in this audit.

## Accounting reconciliation (source-derived)

| Leg | Posting | Effect on NAV |
|---|---|---|
| Draw | `cash` debit / `operating_loan` credit | Cash +X, debt +X → **NAV-neutral** |
| Interest accrual | `interest` debit / `accrued_interest` credit, `debtCents += i` | Expense −i; liability +i → **NAV −i** |
| Repay | `accrued_interest`/`operating_loan` debit / `cash` credit | Cash −P, liability −P → **NAV-neutral** |
| Lien payoff | `operating_loan` debit / `cash` credit | Cash −X, debt −X → **NAV-neutral** |
| Overdraft distress | `fines` debit / `cash` credit | **NAV −10,000¢** (cash already counted) |
| Covenant waiver | `professional_fees` debit / `cash` credit | **NAV −25,000¢ × breaches** |

NAV counts the line's liability directly: `debt = state.finance.debtCents + termLoanDebt` in `scoring.ts#collectRawSums` (`:829-834`), summed into `computeNav` (`:1032-1038`). Because `debtCents` already contains capitalized interest, `accrued_interest` must not be added again; NAV trusts the counter rather than the ledger balance.

So the line itself can never earn; a season using it gains only by deploying the borrowed cash at a return above ~12% (B rating, neutral standing) while the line is outstanding. Emergency micro credit is far more expensive (flat 8% per 10 days ≈ 292%/year, `credit.ts` `:126-146`), so the line is the cheapest distress source, as the docs claim.

## Invariants

| Invariant | Status | Source |
|---|---|---|
| Ledger cash == `finance.cashCents` | Enforced every tick (`assertSummaryInvariants`) and fully (`assertLedger`) | `state/invariants.ts` (`:247-249`, `:1233-1237`) |
| `term_loan` ledger == sum of `termLoans[].balanceCents` | Enforced | `state/invariants.ts` (`:1262-1270`) |
| `finance.debtCents` == `operating_loan` + `accrued_interest` | **Not enforced** | `state/invariants.ts#assertLedger` / `#assertFinance` (`:1232-1329`) |
| `debtCents` non-negative safe integer | Enforced | `state/invariants.ts` (`:253-272`, `:1537`) |
| `operatingLineCents` non-negative safe integer | Enforced | `state/invariants.ts` (`:257-272`, `:1547-1549`) |
| Covenant marker year/format bounded | Enforced | `state/invariants-extra.ts#assertProgramsState` (`:1960-2007`) |
| Ledger balanced, once keys unique | Enforced at every posting | `ledger.ts#postLedgerEntry` (`:150-266`), `#assertLedgerBalanced` (`:437-514`) |

No writer currently breaks the debt parity (all five writers update both the counter and the ledger: `borrowOperatingLine`, `repayOperatingLine`, `accrueInterest`, `syncDebt` via `pay_off_lien`, scenario opening), but nothing catches a future divergence, and NAV would silently trust the counter.

## Repeatability across a year boundary

| Aspect | Behavior | Source |
|---|---|---|
| Debt and ceiling | Persist in `finance`; nothing resets at day 365→1 | `clock.ts#advancePhase` (`:99-131`) |
| Interest | Continues on the carried balance in year 2 | `lending-night.ts` (`:86`) |
| Covenant markers | Year-scoped; old-year breach markers stop breaching but remain until a day-306 cleanup | `covenant-markers.ts` (`:35-46`), `lender.ts` (`:1106-1108`) |
| Frozen line | `line_frozen:<year>` and the reduced `operatingLineCents` persist forever | `lender.ts` (`:1277-1298`) |
| Lender standing | Persists; only decreases | `reputation.ts` (`:74`, `:262-274`) |
| Rating | Persists as `credit_rating:<x>`; the last entry wins | `credit.ts` (`:583-601`) |
| Package limits | Per year (`lender_line_limit:<year>:cents`), so a year-2 run without filing has no package cap | `lender.ts` (`:411-419`) |

A second year is therefore mechanically runnable, but the line can only shrink, never recover.

## Committed-artifact context (not entity evidence)

`docs/reference/scripted-year-baseline.json` records the scripted 365-day driver at seeds 1/2/3, each `completed` with a large NAV loss (seed 1: opening 35,110,638¢ → terminal 12,064,668¢, profit −23,045,970¢); the artifact declares `ruleset: "standard"` and is dated, so it is **committed-artifact** evidence that a year completes without a harness fault in that driver, not evidence about the operating line or about today's `realism_v1` behavior. The CHANGELOG says only seed 3 remains profitable across the regenerated reference year (historical). There is no operating-line-specific lens or mechanic scenario in the artifact.

## Technical support vs economic result

- **Technical support: Partially functional.** The loop runs end to end in source (draw → Night accrual → repayment → rollover → covenant → NAV), with the defects catalogued in `findings-and-fixes.md`. A source-only audit cannot claim a successful 365-day dispatcher run.
- **Economic result: Not verifiable.** No entity-specific seed-1 interest evidence exists (the remaining caveat from the prompt notes), no runtime run was authorized, and the line is a cost source rather than a profit center. What is source-verifiable: ~12%/yr at B rating (≈637,000¢ interest on a fully drawn 5M line for a year), 10,000¢ overdraft distress fee, 25,000¢ per covenant breach waiver, and permanent capacity loss on a refused rollover.

## Findings

- **OLC-09** (Low) — missing debt-to-ledger invariant.
- **OLC-02** (High) / **OLC-06** (Medium) / **OLC-07** (Medium) / **OLC-14** (Low) affect repeatability and cost.

## Stage verdict

**Partially functional technically; economically not verifiable.**
