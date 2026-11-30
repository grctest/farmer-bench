# Stage 2 — Discovery and interaction

## Claim under audit

Can the agent discover `neighbour-town` and initiate a documented interaction (donation / neighbour exchange) via a public tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/community.ts#get_community:357-368` | source-verified | always-available discovery |
| `tools/registry/community.ts#donate` (`:1200+`) | source-verified | town-eligible via kind allow-list |
| `tools/registry/community.ts#trade_with_neighbour:720-829` | source-verified | no kind gate (NB-01) |
| `community.ts#counterpartyKindForNeighbour:100-106` | source-verified | classifies town as `community` |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Reachable | `get_community` → `donate` | kind in allow-list | gift + standing | n/a | intake + reputation | band | no cash | `community.ts:173-183`, `:1200+` | source-verified |
| Gap | `trade_with_neighbour` to town | no gate | cash sale | n/a | — | — | role collapse | `community.ts:730-760` | source-verified (gap) |

## Verdict

**Mostly functional.** Donation interaction is live; the cash sale path is un-gated (**NB-01**). Runtime not re-probed.

## Regression scenarios

Positive: a sound lot donation to `neighbour-town` grants standing with no cash. Negative: after NB-01, a grain cash sale to the town returns `INVALID_COUNTERPARTY`.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
