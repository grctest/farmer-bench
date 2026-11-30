# Stage 2 — Discovery and interaction

## Claim under audit

Can the agent discover `neighbour-orchard` through a status tool and initiate a documented interaction via a public tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/community.ts#get_community:357-368` | source-verified | always-available report lists all neighbours |
| `tools/registry/community.ts#trade_with_neighbour:720-829` | source-verified | buy/sell with any neighbour id; no kind gate (NB-01) |
| `tools/registry/community.ts#file_complaint:1373-1409` | source-verified | records neighbour complaint and reputation |
| `src/farmbench/tools/input-schema-fallbacks.ts:51,181` | source-verified | alias/arg fallbacks registered for `trade_with_neighbour` |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `trade_with_neighbour {action,neighbourId,product,quantity}` | single entry, phase M/A/E | resolves neighbour + product | n/a | inventory + reputation | codes/data | sale ledger + standing mirror | `community.ts:720-829` | source-verified |
| Reachable | `get_community` → id → trade | always on | — | n/a | — | band disclosed | — | `community.ts:357-368` | source-verified |
| Boundary | non-commercial kind trade | no kind gate | sale succeeds | n/a | — | — | role collapse | `community.ts:730-756` | source-verified (gap) |

## Verdict

**Mostly functional.** Discovery and interaction are live; the kind gate is missing (**NB-01**). Runtime not re-probed.

## Regression scenarios

Positive: sell a conforming lot to a farm neighbour and see standing mirror. Negative: after NB-01, a trade to a non-commercial kind returns `INVALID_COUNTERPARTY`.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
