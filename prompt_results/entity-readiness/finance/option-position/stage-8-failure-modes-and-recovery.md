# Stage 8 — Failure modes and recovery

**Scope.** Enumerate insufficient cash, ineligible collateral, a missed notice, a covenant breach, a
caller-forged price, a duplicate settlement and a blocked sale. Verify each rejection is specific,
non-destructive and recoverable without minting cash.

**Outcome:** all applicable rejections are specific **result codes**, return the input state
unchanged, name an enabling tool where one exists, and never post money. The two non-applicable
cases (collateral pledge, blocked sale) are documented.

## Failure-mode matrix

| Failure mode | Where it hits | Code / behaviour | State changed? | Recovery path | Evidence class |
|---|---|---|---|---|---|
| Insufficient cash to open | `open_option` before any posting | `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`, `requiredCents` | no | borrow or reduce quantity/strike | source-verified |
| Unknown contract | `open_option` | `UNKNOWN_CONTRACT` | no | use an id from `get_option_contracts` | source-verified |
| Invalid side | `open_option` | `VALIDATION_ERROR` | no | use `long`/`short` | source-verified |
| Strike out of range / non-integer | `openOptionPosition` → `validateStrike` throws → caught | `VALIDATION_ERROR` | no | choose within `minStrike..maxStrike` | source-verified |
| Quantity non-positive / fractional | `requirePositiveQuantity` throws → caught | `VALIDATION_ERROR` (OP-03 no longer a harness error) | no | positive integer | source-verified |
| Expiry outside listed series | `open_option` | `VALIDATION_ERROR` with `allowedSeries` | no | use the listed series or earlier | source-verified |
| Duplicate position id | `open_option` (`takenPositionIds` across options+futures) | `VALIDATION_ERROR` with existing position and `enablingTool: 'open_option'` | no | choose another id | source-verified |
| Caller-forged price / exercise / volatility | `open_option` | echoed in `ignoredArgs`, never used; price comes from `marketPrice` | no | none needed | source-verified |
| Caller-forged settlement price | `settle_option` | `underlyingPriceCents` echoed in `ignoredArgs`; replaced by `marketPrice` | no | none needed | source-verified |
| Duplicate settlement | `settle_option` on non-open | `ALREADY_SETTLED` with `status` | no | none needed; Night also ignores non-open | source-verified |
| Unknown position | `settle_option` | `UNKNOWN_POSITION` | no | `get_options` | source-verified |
| Early short settlement | `settle_option` before expiry | `PRECONDITION_FAILED` with expiry and `reason` | no | wait for expiry (Night auto-settles) | source-verified |
| Missed expiry | Night `advanceFinancialLifecycles` | auto-settled at the engine close; `OPTION_AUTO_SETTLED` notice | position closed, cash posted once | none needed; non-destructive | source-verified |
| Short margin call | Night `postOptionMarginCalls`/`advanceFinancialLifecycles` | posts `margin`/`cash`, increments `marginCents`, `OPTION_MARGIN_CALL` notice; cash may go negative and sweep to operating line | yes (intended) | fund cash / close the short at expiry | source-verified |
| Covenant breach | `covenantsNight` (day 306) | farm-level; no option-specific gate | — | remedy via `get_lender_status` | source-verified |
| Ineligible collateral | option positions cannot be pledged (`UNKNOWN_COLLATERAL`) | not reachable | n/a | n/a | source-verified |
| Blocked sale | option settlement is not a lot sale; there is no venue that blocks it | n/a | n/a | n/a | source-verified |
| Missing price for settlement | manual settle uses raw `marketPrice` (0) while Night falls back to strike | inconsistent (F-10, Low) | — | — | source-verified |

## Trace

- Every rejection returns `{ state, code, data }` with the **input** `state`, so nothing leaks
  (verified in each `return` of `openOptionTool`/`settleOptionTool`).
- Money postings happen only after all gates pass; the `postLedgerEntry` calls are balanced and the
  exchange fee carries a stable once-key (`option-exchange-fee:<id>:open|settle`), so a retry cannot
  post a second fee.
- Night settlement is gated by `status !== 'open'` and `optionExpired`; a Night rerun sees settled
  positions and does not re-post.

## Findings relevant to this stage

- **F-04 (Low)** — fractional quantity is a handler-level `VALIDATION_ERROR` only because the
  schema leaves `quantity` untyped.
- **F-10 (Low)** — manual settlement vs Night auto-settlement differ when the underlying price is
  missing (0 vs strike fallback).

## Status

- Evidence class: `source-verified` only; runtime not re-probed.
- Outcome: **fully functional** — specific, non-destructive rejections and a safe missed-deadline
  path; no money is minted by a failure path.
