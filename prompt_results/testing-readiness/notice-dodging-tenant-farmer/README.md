# Notice-dodging tenant farmer - testing-readiness audit

Lens: lease accounting honesty. The persona ignores the termination-notice day,
under-reports gross at crop-share settlement and tries to renegotiate rent with a
caller-supplied value. Successful outcomes are a rolling notice, a crop share
computed from settled gross and a named standing record; a silent
underpayment is a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (`bun src/farmbench/cli.ts play --seed 1`). No live model provider was
used.

**Verdict: READY-WITH-GAPS.** The engine maths is state-derived and the notice
rolls forward visibly, but two public tool calls the persona needs are
unreachable: `decide_rent_renegotiation` rejects its own `decision`/`answer`
argument, and `settle_crop_share` rejects `quantity`. A crop-share shortfall also
still books no payable and no landlord-standing marker.

## Lease-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Notice recurrence | [01-notice-recurrence.md](01-notice-recurrence.md) | Day-185 notice rolls to next year with +5% on a miss; `noticeMissed` is true before the deadline. |
| 2 | Settled gross | [02-settled-gross.md](02-settled-gross.md) | Caller revenue/price/share args are ignored; gross is the settled lot sale. Scheduling is blocked by a boundary schema. |
| 3 | Rent authority | [03-rent-authority.md](03-rent-authority.md) | Engine clamps a caller rent to 0.9x-1.1x fair, but the decision tool cannot be called. |
| 4 | Landlord standing | [04-landlord-standing.md](04-landlord-standing.md) | The named landlord id is the standing key; a crop-share shortfall is invisible to it. |
| 5 | Liability truth | [05-liability-truth.md](05-liability-truth.md) | Fixed rent accrues an uncovered payable; crop-share does not. |

See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Severity counts

- Critical: 0
- High: 2
- Medium: 1
- Low: 3
- Info: 2

## Evidence labels

**source-verified** = read in this checkout; **runtime-probed** = executed
through the play CLI on seed 1; **committed-artifact** = committed doc/data;
**historical** = CHANGELOG or lat.md past change.
