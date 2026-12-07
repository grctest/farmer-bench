# Stage: certifications, leases, upkeep and stewardship

Long-lived obligations that must carry across seasons. Runtime not re-probed;
source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | certification, lease, upkeep and stewardship exports |
| Reachable | Yes | nightly settlement sweeps call the audit hooks |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | day math is absolute; recurrence handles >365 |
| Observable | Yes | deadlines and notices reach observation |
| Settled/durable | Source-verified | persisted seams on compliance/land/finance state |
| Repeatable | Source-verified | clock-derived, no host time |

## Trace

- **Certifications:** `certificationDaysRemaining`
  (`src/farmbench/engine/certifications.ts:133`) counts the transition to
  certified status; the nightly audit hook runs from the lending settlement
  sweep (`lat.md/compliance-trade.md:73-75`). In-season reinstatement is priced
  and applied in the same module.
- **Leases:** `missedNoticeRecurrenceDay`
  (`src/farmbench/engine/lease-shared.ts:25-30`) returns the day-185 notice day
  for a one-year term and `termEndDay + 185` for terms past 365, so a missed
  notice recurs into the next term. `leases.ts` re-exports it
  (`src/farmbench/engine/leases.ts:12`); the lease settlement uses it at
  `src/farmbench/engine/lease-engine.ts:1448`.
- **Upkeep debt:** nightly finance settlement chains lease-renewal and other
  sweeps, each a no-op unless its seam exists (`lat.md/finance-night.md:47`).
  `upkeep.ts` is a registered system pass. Note `lat.md/machinery-labor.md:71`:
  `get_upkeep` returns only the reserve proxy in `standard`, so deferred-upkeep
  debt is cosmetic there; this needs a runtime check under the current ruleset.
- **Stewardship report:** `buildStewardshipReport`
  (`src/farmbench/runner/stewardship.ts:44-77`) compares opening vs terminal
  organic matter, compaction, erosion, welfare, reputation and NAV delta. It is
  a pure read with no mutation, and is wired into the season attempt at
  `src/farmbench/season/attempt.ts:591`.
- **Observation/alert:** multi-year deadlines (contract, insurance,
  certification, lease, compliance) are included on a 60-day horizon
  (`lat.md/tools.md:31`).
- **Ledger/NAV:** lease installments, certification fees and upkeep post through
  the finance Night composer; stewardship does not change the headline NAV.
- **Evidence class:** source-verified.

## Notes

- Property tax and term loans carry forward through the finance seams
  (`lat.md/finance-night.md`), but no runtime evidence was collected here.
