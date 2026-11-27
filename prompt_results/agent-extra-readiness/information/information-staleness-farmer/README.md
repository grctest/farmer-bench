# Information staleness farmer — audit index

**Verdict: MOSTLY FUNCTIONAL — date algebra and expiry gates are live across all artifacts; imagery and letters warn before expiry, advice does not.**

Lens: stale advice, imagery and letters are flagged before expiry, with an enabling tool that refreshes them. Persona: an AI agent playing a fixed-seed (`--seed 1`) season, letting artifacts age, watching for pre-expiry alerts and following the named tool. **Method: source-verified only** — no runtime probe was run (`bun` unavailable).

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Dated records + tools surfaced |
| 2 Dating primitives | [02-dating-primitives.md](02-dating-primitives.md) | 365-day algebra live |
| 3 Expiry check | [03-expiry-check.md](03-expiry-check.md) | Consulted before use |
| 4 Pre-expiry imagery alerts | [04-preexpiry-imagery-alerts.md](04-preexpiry-imagery-alerts.md) | Fires 2 days early |
| 5 Enabling tool | [05-enabling-tool.md](05-enabling-tool.md) | All alerts name a tool |
| 6 Advice and letters | [06-advice-and-letters.md](06-advice-and-letters.md) | Letters yes, advice no |
| 7 Decision effect | [07-decision-effect.md](07-decision-effect.md) | Refresh changes settlement |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | A/B not executed |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 0 High, 1 Medium, 2 Low |

**Design anchors read:** `README.md`, `lat.md/information-programs.md#Information dating`, `lat.md/crops.md#Precision imagery and decision support` (non-test docs only).

**Headline:** `infoNotExpired` is a single shared freshness predicate used by sensors, subscriptions, letters, consultations, imagery and advice reads, so expiry is checked in one place. Imagery raises a dated `order_imagery` alert two days before lapse; advice only reports `STALE_ADVICE` when the agent tries to use an already-expired read.
