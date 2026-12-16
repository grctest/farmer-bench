# Used equipment sale — agent-readiness audit

Lens: resale value scaled by condition with gain/loss posting and work-order binding. Persona: an AI
agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY.** `sell_machine` refuses leased, lien-pledged and work-order-bound machines, quotes
from the canonical condition/hours/age resale basis, nets commission and transport, posts the
gain/loss against book value, and removes the asset from NAV.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Condition, resale and book value visible. |
| 2 | Condition scaling | [02-condition-scaling.md](02-condition-scaling.md) | Condition moves the quote. |
| 3 | Book value | [03-book-value.md](03-book-value.md) | `resaleValueCents` is live NAV state. |
| 4 | Work-order binding | [04-work-order-binding.md](04-work-order-binding.md) | `MACHINE_IN_USE` blocks with order ids. |
| 5 | Sale call | [05-sale-call.md](05-sale-call.md) | Tool exposed; caller price labels ignored. |
| 6 | Gain/loss posting | [06-gain-loss-posting.md](06-gain-loss-posting.md) | Gain to other income, loss to disposal loss. |
| 7 | NAV reflection | [07-nav-reflection.md](07-nav-reflection.md) | Machine removed, cash added. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash/NAV move; forced basis differs. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
