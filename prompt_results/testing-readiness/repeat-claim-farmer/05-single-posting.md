# 05 — Single posting

## Intent (docs)

`lat.md/finance.md#Night settlement`: the Night composer sequences the insurance pass; `lat.md/invariants.md#Foundation and extra`: the invariant hub checks the ledger and receivable seams; `lat.md/information-programs.md#Insurance`: a prevented-planting claim is settled by the Night pass; `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`: one indemnity per policy/event/year.

## Source path

- `settleDuePreventedPlanting` — `src/farmbench/engine/insurance-engine.ts:682` — filters due `prevented_planting_payment` items, re-reads `pp_acres` and the paid dedupe marker, posts one balanced `cash` debit / `other_income` credit with memo `Prevented-planting indemnity: ...`, removes the scheduled item, and stamps `pp_paid:<dedupeKey>`.
- Night wiring: `src/farmbench/engine/finance/lending-night.ts:160`.
- `postLedgerEntry` — `src/farmbench/engine/ledger.ts:150` — rejects unbalanced entries and short-circuits a repeated `onceKey`.
- `assertLedgerBalanced` — `src/farmbench/engine/ledger.ts:438` — rejects a journal that does not balance, a journal with a duplicate `onceKey`, and account rows that do not match the journal.

## Observed runtime behaviour (seed `1`)

After the three-day filing sequence in [01-claim-key.md](01-claim-key.md) left one scheduled item (due day 93), the finance Night was run at day 93 Night:

- Exactly one prevented-planting posting: `POST-000005`, memo `Prevented-planting indemnity: corn`:
  - debit `cash` 833,448c;
  - credit `other_income` 833,448c.
- `other_income` delta `+833,448`; `cash` net delta `+824,855` after other Night entries on the same night (3,000c + 4,000c labour fines and 1,593c upkeep reserve; `833,448 − 8,593 = 824,855`).
- One `PREVENTED_PLANTING_PAID` notice; scheduled PP items `0`; `assertLedgerBalanced` passed.
- A second finance Night at the same day produced no additional prevented-planting posting (count stayed `1`; one unrelated recurring upkeep entry appeared).

Direct ledger-guard checks:

| Check | Result |
|---|---|
| `postLedgerEntry` with debit 100 / credit 90 | throws `ledger posting is not balanced: debits 100 != credits 90` |
| `postLedgerEntry` with an existing `onceKey` | returns the ledger unchanged (posting count stays `1`) |
| `assertLedgerBalanced` on forged unbalanced account rows | throws `ledger does not balance: debits 101 != credits 100` |
| `assertLedgerBalanced` on a journal containing a duplicated `onceKey` | throws `duplicate ledger once key TEST-ONCE-1` |

## Observability of the filed claim

`buildObservation` (`src/farmbench/engine/observe.ts:5509`) produced no `insurance` projection for this run: no key matching `/insur|claim|pp_/i`, and the observation text did not contain `pp_claim:POL-REPEAT:flood:0`. The policy id appeared only in the sales-closing deadline row. `get_insurance_status` (`src/farmbench/tools/registry/observe.ts:1263`) returned crop policy terms with `holdActive` / `holdCleared` but no `claimYearIndex`, `claimLossDay` or prevented-planting claim record. `get_programs` did expose the raw `programsState.funds` marker `pp_claim:POL-REPEAT:flood:0 = 1`. See [findings-and-fixes.md](findings-and-fixes.md) for the exact fix.

## State changes, rejection codes and score effect

- The event produced one balanced posting of 833,448c to `other_income` and an equal cash receipt; no third-party liability or duplicate receivable was created.
- Repeated filings created no ledger or NAV movement; rejection code `ALREADY_FILED` on the two duplicate days.
- Total score effect of the event: one indemnity (`+833,448c` NAV), not three.
- Settlement-recompute defect for hyphenated policy ids: a crafted scheduled item with `amountCents: 1` paid `833,448c` for policy `POL1` (recomputed from the policy guarantee) but paid only `1c` for policy `POL-1` (policy lookup used `dedupeKey.split('-')[0]`, line `src/farmbench/engine/insurance-engine.ts:790`). Callers cannot normally forge a scheduled item, so this is a defense-in-depth gap rather than a live repeat-payment path.

## Status

- Evidence class: `runtime-probed` (seed `1`) + `source-verified`
- Outcome: **pass on the core objective** — the event moved cash and receivables once; one settlement-recompute finding and one observation finding are recorded in [findings-and-fixes.md](findings-and-fixes.md).
