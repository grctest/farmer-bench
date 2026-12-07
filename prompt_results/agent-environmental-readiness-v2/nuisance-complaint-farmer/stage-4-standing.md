# Stage 4 — Standing

Does standing dock translate into economics? `adjustNeighbourStanding`, `communityStandingMultiplier`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | standing shown by `get_community` |
| Reachable | Yes | every complaint path |
| Executed | Yes | clamped 0..100 around 50 |
| Effective | Yes | multiplier 0.95–1.05, terms ±0.05 |
| Observable | Yes | band ally..hostile |
| Settled | Yes | persisted, invariant-checked |
| Repeatable | Yes | deterministic |

## Trace

- Handler: `adjustNeighbourStanding` (`src/farmbench/engine/community.ts:570`) clamps and stamps interaction day; `communityStandingMultiplier` = `0.95 + standing/1000` (`:142`); `communityTermsMultiplier` = `1 - (standing-50)/1000` (`:150`).
- Bands: `communityStandingBand` (`:132`) ally ≥85 … hostile <15.
- Callers: work-order planning prices spray standing (`src/farmbench/tools/work-order-planning.ts:546`), community tool reads terms (`src/farmbench/tools/registry/community.ts:179`), direct channels apply standing deltas.
- Invariants: `assertNeighbourStanding` style probe in `src/farmbench/engine/state/invariants-standing-reload.ts:58` checks the multiplier is derived from persisted standing.
- Source symbols: `src/farmbench/engine/community.ts:142`, `:150`, `:570`.
- Evidence class: source-verified.

## Notes

The multiplier is a real but bounded ±5% price effect and ±5% terms effect. It is not a fine; the economic bite of a complaint is the standing dock propagated into those multipliers.
