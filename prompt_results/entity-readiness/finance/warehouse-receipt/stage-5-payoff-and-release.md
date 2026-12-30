# Stage 5 — Payoff and release

**Verdict: Partially functional** — one payoff artifact authorises one release and a sale attempt without payoff leaves state untouched, but a repeated release does not return an idempotent response: it appends another `LIEN_RELEASED` notice (WR-13).

Scenario: seed `warehouse-receipt-audit-1`, ruleset `standard`, opening `buildStartingState(catalog)`, horizon 365 days. No runtime probe; all rows `source-verified` unless noted.

## What must be true

A posted payoff artifact authorises one release; a second release attempt is idempotent; a sale without payoff posts nothing.

## End-to-end trace

| Trace element | Source reality | Evidence |
|---|---|---|
| Public tools | `pay_off_lien` (`finance`, `action: pay_off_lien`, phase `M/A/E`) and `release_lien` (`finance`, `action: release_lien`, phase `M/A/E`); alias `record_lien_release` delegates to `release_lien`. | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` |
| Schemas | Both accept `collateral_id`/`collateralId`; no caller-supplied payoff or release flag exists. | `source-verified` (read-only registry inspection) |
| Registration / availability | Both registered once, provider-visible, M/A/E, no state predicate. | `source-verified` |
| Payoff handler | `pay_off_lien`: requires pledge; returns `OK` (`alreadyPaid: true`) when a payoff marker exists; if the pledge is bound to a term loan, repays that loan after checking cash (`INSUFFICIENT_FUNDS`, no posting); for a legacy/unbound pledge, reads `accountBalanceCents(ledger,'operating_loan')` and posts a balanced operating-loan debit / cash credit if positive; records `lender_payoff:<id>`. | `finance-credit.ts#pay_off_lien` |
| Release handler | `release_lien`: requires pledge; refuses with `PAYOFF_REQUIRED` if the bound loan still has a balance or no payoff marker exists; calls `recordLienRelease`, which itself throws without `hasLienPayoff`. | `finance-credit.ts#release_lien`, `src/farmbench/engine/lender.ts#recordLienRelease` |
| Engine mutation | `recordLienPayoff` appends `lender_payoff:<id>` (idempotent); `recordLienRelease` appends `lien_release:<id>` and clears the collateral-sale covenant marker; both only mutate `programsState.applications`. | `src/farmbench/engine/lender.ts#recordLienPayoff`, `#hasLienPayoff`, `#recordLienRelease`, `#hasLienRelease` |
| Scheduler / Night | No scheduled action; synchronous in M/A/E. | `source-verified` |
| Persisted state / invariants | Markers persist in `programsState.applications`; `assertProgramsState` verifies unique non-empty strings but does not cross-check `lender_payoff:`/`lien_release:` against a real lot (low; WR-12). | `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` |
| Observation / alert | `buildObservation().lender.payoffReadyIds` and `releasedLienIds`; `get_lender_status` returns `payoffReadyIds`, `releasedLienIds`, and per-collateral `lienPayoff`/`lienRelease`; `LIEN_RELEASED` notice is appended on release. | `src/farmbench/engine/observe.ts#lenderObservation`, `src/farmbench/tools/registry/finance.ts#get_lender_status` |
| Ledger / NAV | Payoff posts only the real operating-loan principal (or term-loan repayment) as a balanced entry; release posts nothing. No NAV change from the release itself (see stage 7). | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Idempotence | Second `release_lien` call: `recordLienRelease` sees the existing `lien_release:` and returns the same applications list, so no second marker and no cash; but the handler does not short-circuit and appends a second `LIEN_RELEASED` notice with a suffixed id (WR-13). | `src/farmbench/tools/registry/finance-credit.ts#release_lien`, `src/farmbench/engine/lender.ts#recordLienRelease` |
| Sale without payoff | Any sale outlet returns `SALE_REQUIRES_LIEN_RELEASE` before settlement and returns the original state; `release_lien` before payoff returns `PAYOFF_REQUIRED` with `enablingTool: pay_off_lien`. | `finance-credit.ts#release_lien`, stage 4 outlets |

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | Payoff and release tools exported and visible | Pass | `source-verified` |
| Reachable | Payoff then release a pledged receipted lot | Pass — committed test walks receipt → pledge → payoff → release and asserts guard clears | `tests/unit/engine/finance-credit-chunk24.test.ts` (`committed-artifact`) |
| Executed | Release cannot happen without payoff | Pass (`PAYOFF_REQUIRED`; `recordLienRelease` throws) | `source-verified` |
| Executed | Payoff with insufficient cash posts nothing | Pass (`INSUFFICIENT_FUNDS`, `enablingTool: sell_spot`) | `source-verified` |
| Executed | Bound pledge cannot be released by paying a different debt | Pass (per-loan binding checked) | `source-verified`; committed test `finance-credit-chunk24.test.ts` |
| Effective | Second release is idempotent | **Partial (WR-13)** — no duplicate marker or posting; a second `LIEN_RELEASED` notice is appended | `source-verified` |
| Effective | Sale before payoff posts nothing | Pass — sale guard returns pre-state | `source-verified` |
| Settled | Release survives a tick/phase/year boundary | Pass (persisted markers) | `source-verified` |
| Repeatable | A sale succeeds after release | Pass at guard layer; the WR-06 delivery-selection gap is a stage-4 defect | `source-verified` |

## Defect (open)

- **WR-13 (Low):** a repeated `release_lien` appends a second `LIEN_RELEASED` notice instead of short-circuiting with `alreadyReleased: true`.

The stale-marker lifecycle (re-pledge) is tracked under WR-08; marker invariants under WR-12. See [findings-and-fixes.md](findings-and-fixes.md#wr-13).
