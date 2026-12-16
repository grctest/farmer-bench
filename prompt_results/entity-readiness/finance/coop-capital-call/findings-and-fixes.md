# Findings and fixes — co-op capital call and default

Re-derived from commit `04d291f4c`.

## COOP-A — High [source-verified] — the defaulted call is not a NAV liability

- Where: `src/farmbench/engine/coop-system.ts#applyCoopCallDefault` writes only `coop_call_default_cents:<year>` into `programsState.funds` and impairs equity; `coopCallDebtKey` has no ledger account and `src/farmbench/engine/scoring.ts#computeNav` never reads it.
- Why: after a default the farm still owes the co-op, but NAV, covenants and solvency show nothing. A farm can look solvent while carrying the full unpaid call.
- Fix: book the unpaid call as a liability (ledger account and NAV obligation), or reduce co-op equity permanently and document that the debt is non-recoverable.
- Positive regression: a default lowers NAV by the unpaid call and `get_insolvency_status`/covenants see it.
- Negative regression: a paid call leaves no residual liability.

## COOP-B — Medium [source-verified] — a call can default seven days early

- Where: `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls` shifts the due date and increments deferrals, then `#settleOverdueCoopCalls` (same Night, `lending-night.ts`) defaults any call with `deferrals > COOP_CALL_DEFERRAL_CAP` without checking the due date.
- Why: the fourth Night deferral is immediately followed by a default, before the newly shifted due date.
- Fix: require the item to be due before defaulting, or reorder the passes.
- Positive regression: default occurs on the due date after four deferrals.
- Negative regression: no default on the night the fourth deferral is recorded.

## COOP-C — Medium [source-verified] — equity restoration is not bounded by the write-down

- Where: `src/farmbench/tools/registry/finance.ts` defaulted-call payment handler: cash credit, `coop_equity` debit, `coop.equityCents += debtCents`.
- Why: the default impaired only 5% of equity, but payment restores the full call; NAV is unchanged and the penalty is hidden. Whether the payment is a capital contribution or a settlement needs a decision.
- Fix: persist per-call written-down cents and cap the restoration, or document that the payment buys equity at face.
- Positive regression: paying cannot raise equity above pre-default plus the actual contribution.
- Negative regression: the default penalty remains visible in NAV until paid.

## Resolved / not re-reported

- COOP-01 `NO_OUTSTANDING_CALL`; COOP-02 `CALL_ALREADY_SCHEDULED`; COOP-03 bounded deferral; COOP-05 deferral rolls into the next year. Day-30 issue, integer sizing, unique id, once-only default guard and ledger/equity parity are present.
