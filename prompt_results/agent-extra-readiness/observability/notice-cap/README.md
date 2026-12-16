# Notice cap - agent-readiness audit

Lens: notice truncation and id-sort semantics keep the agent's view stable and
honest.
Persona: an AI agent on a fixed-seed (`--seed 1`) season provokes a notice burst
and reads `noticeCount` beside the visible notice list, checking whether the
last-100 id-sorted slice dropped a notice that carried an enabling tool.

**Verdict: READY-WITH-GAPS.** The cap is exactly 100, the list is id-sorted,
and `noticeCount`/`noticesDropped` report the gap honestly. But notices carry no
severity, the priority rule is pond-only, and the provider prompt re-trims the
list to the last 25 by id without recording which notices were dropped.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Observation tool registered. |
| 2 | Notice production | [02-notice-production.md](02-notice-production.md) | Stable id per event, suffix on collision. |
| 3 | Cap mechanics | [03-cap-mechanics.md](03-cap-mechanics.md) | Actionable-first, then last-N. |
| 4 | Id-sort semantics | [04-id-sort-semantics.md](04-id-sort-semantics.md) | Sorted by code units after selection. |
| 5 | Count integrity | [05-count-integrity.md](05-count-integrity.md) | `noticeCount` is the merged total. |
| 6 | Enabling-tool loss | [06-enabling-tool-loss.md](06-enabling-tool-loss.md) | A dropped notice can carry the only tool. |
| 7 | Dedup | [07-dedup.md](07-dedup.md) | Suffix twins possible; dedup report opt-in. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No burst probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
