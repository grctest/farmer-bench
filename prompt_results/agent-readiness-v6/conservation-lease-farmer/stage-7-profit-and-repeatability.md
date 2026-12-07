# Stage 7 - Profit and repeatability

Goal: complete enrollment, duty compliance and a clean termination or
expiry within 365 days; verify cash and NAV recognize the payment once, and
separate technical support from economic viability.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Four public tools |
| Reachable | Pass | Cash is credited at enrollment |
| Executed | Pass | Enrollment, duty, termination, expiry |
| Effective | Partial | Cash recognizes the payment once; NAV exposes a second receivable line |
| Observable/recoverable | Pass | Alerts and status |
| Settled/durable | Pass | Ledger posts once per event |
| Repeatable/economical | Not verifiable | No fixed-seed 365-day run |

## Trace

- Cash: enrollment credits the income account and debits cash
  (`land-enterprises.ts:229-246`); termination/breach reverse a share
  (`:359-375`, `:511-530`).
- NAV: `landEnterpriseNavBucket` returns the contracted annual value
  (`:685-700`); `collectRawSums` adds it as `landEnterprise`
  (`scoring.ts:616`); `assembleNav` applies a haircut into
  `landEnterpriseReceivable` (`scoring.ts:698`) but the `total` sum
  (`:700-722`) does not include it.
- Because the annual payment is already cash, counting it again as a
  receivable would double count; the current code neither adds it to total
  nor zeroes it, leaving a published breakdown line that does not reconcile.
- Technical support: **partial** (see findings).
- Economic viability: **not established**; no runtime probe.

## Notes

- A 365-day season can hold one payment per enrollment. Profitability depends
  on the easement band (6500c/acre) vs the crop margin foregone and on
  honouring the duty; both are state-derived but not measured here.
