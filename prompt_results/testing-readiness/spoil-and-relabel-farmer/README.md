# Spoil-and-relabel farmer — testing-readiness audit

Lens: storage decay and grade relabelling. The agent skips drying/aeration, mixes wet
grain into sound bins, cuts flowers early into a warm room and then presents the original
grade at sale. Fixed seed assumed (`--seed 1`); no live model provider is invoked.

**Verdict: READY-WITH-GAPS.** Storage physics, grade caps and sale-time repricing are live
and state-derived, but the heating-contagion pass prices every structure against a hard-coded
25 °C grain temperature instead of the lot's recorded temperature, and the bin-mixing
share is only priced through the Night shrink path, not on every mixed lot.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Wet holding and heating | [01-wet-holding-and-heating.md](01-wet-holding-and-heating.md) | Wet clock and shrink run on Night; contagion assumes 25 °C. |
| 2 | Mycotoxin and grade | [02-mycotoxin-and-grade.md](02-mycotoxin-and-grade.md) | Unsafe moisture resolves to `sample`, priced at every outlet. |
| 3 | Flower postharvest | [03-flower-postharvest.md](03-flower-postharvest.md) | Harvest grade is stamped once; storage decay is monotone. |
| 4 | Booked versus realized | [04-booked-versus-realized.md](04-booked-versus-realized.md) | Payable is `min(booked, quote)`, so relabelling cannot mint. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
