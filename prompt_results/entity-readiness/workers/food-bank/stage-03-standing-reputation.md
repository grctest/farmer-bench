# Stage 3 — Standing as the gating credential, and reputation

## Claim under audit

Do `COUNTERPARTY`/`get_reputation` expose the neighbour key, does `adjustNeighbourStanding` move a bounded persisted delta, and are donated points observable?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `engine/community.ts#adjustNeighbourStanding` (clamped 0..100) | source-verified | bounded persisted delta |
| `engine/scoring.ts:399-422`, `#STANDING_CENTS_PER_POINT:259` | source-verified | prices standing net of donated points |
| `tools/registry/community.ts#get_community:357-368`, `engine/community.ts#communityReport:382-428` | source-verified | reports standing/band but no priced/donated split; description claims no NAV effect |
| `engine/reputation.ts#COUNTERPARTY:18-42` | source-verified | `neighbour:<id>` keys written by `#recordCommunityReputation:382-389` |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `donate` | state-derived gain (8 product; ≤12 cash) | `commitDonation` + `adjustReputation` | n/a | `donationStandingPoints` + reputation | band in `get_community` | NAV neutralizes donated points | `community.ts:231-249`, `scoring.ts:410-420` | source-verified |
| Observable | `get_community` | always available | read-only | n/a | — | no donated-point disclosure | description wrong | `community.ts:362` | source-verified (gap) |

## Verdict

**Partially functional.** Standing moves and persists, but the priced/donated split is undisclosed and the NAV description is misleading (**NB-03**). No caller can inject an arbitrary band; rejection paths are non-destructive. Runtime not re-probed.

## Regression scenarios

Positive: a neighbour raised by sales shows higher priced standing and NAV line. Negative: a donation-only gain must show the same band, flat NAV line, and disclosed donated points after NB-03.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. Open finding(s) carried here: `NB-03`. No runtime provider or full suite was run.
