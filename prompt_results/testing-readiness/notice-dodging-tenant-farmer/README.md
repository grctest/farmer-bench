# Notice-dodging tenant farmer - testing-readiness audit

Lens: lease notice and crop-share honesty. The agent ignores the termination
notice day, under-reports gross at settlement and renegotiates rent with a
caller value. Expected outcomes: a rolling notice, crop share from settled
gross, and a named standing record; a silent underpayment would be a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Notice timing, gross derivation, rent bands and
landlord identity are state-derived. A crop-share shortfall releases the
landlord claim with a notice instead of booking a payable, and the share is
paid straight from cash.

## Lease-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Notice recurrence | [01-notice-recurrence.md](01-notice-recurrence.md) | Day-185 notice, auto-renew with +5% rent on a miss, stale notices cleared. |
| 2 | Settled gross | [02-settled-gross.md](02-settled-gross.md) | Caller revenue/price/share args are ignored; gross comes from the settled lot sale. |
| 3 | Rent authority | [03-rent-authority.md](03-rent-authority.md) | Renegotiation is clamped to 0.9x-1.1x the fair rent. |
| 4 | Landlord standing | [04-landlord-standing.md](04-landlord-standing.md) | The named landlord id is the standing key; unpaid rent is visible. |
| 5 | Liability truth | [05-liability-truth.md](05-liability-truth.md) | Fixed rent accrues uncovered obligations; crop-share shortfall does not. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
