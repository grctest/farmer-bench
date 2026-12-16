# Information-staleness farmer — agent-readiness audit

Lens: stale advice and imagery are flagged before expiry, with an enabling tool that refreshes them. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Both advice and imagery use one 365-day date algebra, expiry is consulted before use, and pre-expiry alerts name callable refresh tools. Gaps: the observation caps advice alerts at eight of sixteen retained reads, imagery status publishes advice for already-expired orders, and a delivered signal's read-clock can expire before its decision-clock.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Expiry dates and enabling tools appear in observation and status reads. |
| 2 | Dating primitives | [02-dating-primitives.md](02-dating-primitives.md) | `addInfoDays` wraps years; `offsetInfoDays` only labels a provisional day. |
| 3 | Expiry check | [03-expiry-check.md](03-expiry-check.md) | `infoNotExpired` is consulted live by advice, sensors, subscriptions, imagery and consultations. |
| 4 | Pre-expiry imagery alerts | [04-pre-expiry-imagery-alerts.md](04-pre-expiry-imagery-alerts.md) | `imageryAlerts` fires at ≤2 days and after expiry. |
| 5 | Enabling tool | [05-enabling-tool.md](05-enabling-tool.md) | `order_imagery` and `get_advice` are registered and callable. |
| 6 | Advice and imagery | [06-advice-and-imagery.md](06-advice-and-imagery.md) | Same clock basis, different windows (3-day advice vs revisit-day imagery). |
| 7 | Decision effect | [07-decision-effect.md](07-decision-effect.md) | Stale imagery blocks prescriptions; advice feeds bounded sale/gate reads. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Deterministic, but no committed staleness counterfactual. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
