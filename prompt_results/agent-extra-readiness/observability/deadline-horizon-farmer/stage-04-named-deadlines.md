# Stage 4 - Named deadlines

## Contract

Named contract dates, lease notices and RMA cutoffs use a much longer (about
60-day) horizon so the agent can act before the window closes.

## What works (source-verified)

- `NAMED_DEADLINE_HORIZON_DAYS = 60`
  (`src/farmbench/engine/observe-alerts.ts:232`), applied at
  `observe-views.ts:4457-4461`.
- `namedDeadlines` (`observe-alerts.ts:512-940`) pushes, among others:
  marketing-contract deliveries (`schedule_delivery`), specialty deliveries
  (`settle_specialty_contract`), option expiries (`settle_option`), futures
  expiries (`close_position`), term-loan dues
  (`get_upcoming_obligations`), RMA sales-closing / acreage-report / premium /
  Dec-10 cutoff dates, per-policy insurance dates, certification expiry and
  reinstatement, lease notice (`give_lease_notice`) and renewal
  (`get_lease_status`), negotiation expiry, non-crop policy renewals,
  safety inspections and lease rent from the 60-day obligation report.
- The RMA Dec 10 cutoff is always included even when it falls outside the
  60-day window (`observe-views.ts:4472-4489`), so it cannot silently disappear.

## What is broken or missing

- **D-01 (Medium):** some actionable named deadlines carry no enabling tool:
  `insurance:rma:premium_due` and each policy's `premium_due` are pushed
  without a tool argument (`observe-alerts.ts:642-647,672-677`), and
  certification expiry has none (700-706). The agent sees a due date it cannot
  map to an action.
- **D-05 (Low):** the lease-rent loop is the only consumer of the 60-day
  obligation report (`observe-alerts.ts:740-750`); other payable rows from the
  same report are computed and then dropped.
- `namedDeadlines`' `push` correctly gates tool references on `ok === true`
  (`observe-alerts.ts:526-546`) - the obligation path does not (D-06).

## Evidence

| Claim | Source |
| --- | --- |
| 60-day horizon | `observe-alerts.ts:232`; `observe-views.ts:4457-4461` |
| Named sources | `observe-alerts.ts:512-940` |
| RMA always included | `observe-views.ts:4472-4489` |
| Missing tools | `observe-alerts.ts:642-647,672-677,685-691` |
| 60-day report under-used | `observe-alerts.ts:740-750` |

A named date vs its action window in a seeded run: **not re-probed**.
