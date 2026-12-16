# Roll cancel force majeure — agent-readiness audit

Lens: priced rolls, spot buybacks and evidence-gated relief must pay published fees. Persona: an AI
agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** All three helpers have live registry callers, the roll fee and cancel
spread/fee post to the ledger, and force-majeure evidence is state-derived with caller booleans
ignored. Gap: an in-band caller fee override is accepted, so the "published" fee can be lowered by
the caller.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Contract state and fee bands exposed. |
| 2 | Outcome helpers | [02-outcome-helpers.md](02-outcome-helpers.md) | All three have live callers. |
| 3 | Fee bands | [03-fee-bands.md](03-fee-bands.md) | Bands bound, but in-band caller fee is honoured. |
| 4 | Roll | [04-roll.md](04-roll.md) | Fee charged; spread unrealized until settle. |
| 5 | Cancel | [05-cancel.md](05-cancel.md) | Buyback + fee posted, contract excused. |
| 6 | Force majeure | [06-force-majeure.md](06-force-majeure.md) | Evidence gate blocks; relief on grant. |
| 7 | Dispatcher probe | [07-dispatcher-probe.md](07-dispatcher-probe.md) | Each tool mutates state or posts. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Fees reach cash; no paired lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
