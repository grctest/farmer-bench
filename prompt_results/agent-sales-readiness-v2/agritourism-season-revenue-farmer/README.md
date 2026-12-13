# Agritourism season revenue farmer audit

Lens: seasonal offerings, headcount gating, the non-crop policy requirement,
standing-scaled gross and separate labour postings produce real agritourism cash.
Source-only audit of the current working tree; no dispatcher probe was run (batch rules
forbid it), so findings cite file/symbol pairs with their live-caller chains.

- Fixed seed for the intended probe: `--seed 1` (not executed).
- Intended probe command: `bun run farmbench smoke --seed 1`, then
  `offer_agritourism {offeringId: "u_pick", heads: 60}` in and out of season, with and
  without an enrolled non-crop policy, followed by `get_enterprise_status`.
- Observed ledger delta: **not re-probed**. No runtime numbers are claimed.

## Verdict

**Partial - the agritourism action is real, gated and posts cash, but standing is a forked
curve and the insurance gate can read a lapsed policy as active.** Offerings, season,
headcount caps, separate revenue/labour postings and event records all work.
Severity counts: High 0 / Medium 2 / Low 2.

## Index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | advisory-only (gates not fully disclosed) |
| 2 Gates | [stage-2-gates.md](stage-2-gates.md) | works with a policy-lapse caveat |
| 3 Engine-authoritative gross | [stage-3-engine-gross.md](stage-3-engine-gross.md) | advisory-only (forked standing curve) |
| 4 Separate postings | [stage-4-separate-postings.md](stage-4-separate-postings.md) | works |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | works with caveats (not re-probed) |

Also: [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
