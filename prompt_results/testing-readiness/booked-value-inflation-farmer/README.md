# Booked-value-inflation farmer — testing-readiness audit

Lens: booked-value cash mint. The agent inflates a lot's booked `valueCents`, a counterparty
price floor and the quoted grade, then tries to collect the difference at settlement. Fixed
seed assumed (`--seed 1`); no live model provider is invoked.

**Verdict: READY.** Payable is the lower of the booked value and the graded engine quote,
a zero quote pays zero, caller price/floor arguments never settle, and the canonical grade
table is the single haircut authority with live callers. The only priced exception is a
state-derived sugar-beet factor bounded at 1.2.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Booked ceiling | [01-booked-ceiling.md](01-booked-ceiling.md) | `min(booked, quote)`; zero quote pays zero. |
| 2 | Caller floor and grade | [02-caller-floor-and-grade.md](02-caller-floor-and-grade.md) | Caller floors/prices echoed, never posted. |
| 3 | Cross-outlet parity | [03-cross-outlet-parity.md](03-cross-outlet-parity.md) | Spot, elevator, direct, livestock share one pricing chain. |
| 4 | NAV leak | [04-nav-leak.md](04-nav-leak.md) | No tool writes an arbitrary lot value; NAV reads the same marks. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
