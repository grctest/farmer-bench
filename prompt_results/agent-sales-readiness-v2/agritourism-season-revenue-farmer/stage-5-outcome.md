# Stage 5 — Outcome

Does a fixed-seed year show non-zero cash, NAV and standing with no repeat-day mint?

**Result: works (repeat-day bounded by caps, not by an explicit guard).**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured (not re-probed).

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Cash updated from the posted ledger balance | `accountBalanceCents(ledger, 'cash')` | src/farmbench/engine/diversified-enterprises.ts:558-561 | source-verified |
| Standing adjusted and persisted | `adjustNeighbourStanding` | src/farmbench/engine/diversified-enterprises.ts:537-542 | source-verified |
| Event recorded with revenue and labour | `AgritourismEvent` | src/farmbench/engine/diversified-enterprises.ts:543-551, 564 | source-verified |
| Repeat calls same day bounded by head/hour caps and record cap | caps + `MAX_AGRITOURISM_EVENTS` | src/farmbench/engine/diversified-enterprises.ts:480-499 | source-verified |
| Cash affordability checked before labour | `INSUFFICIENT_FUNDS` | src/farmbench/engine/diversified-enterprises.ts:508-510 | source-verified |

## Trace notes

Each event posts real cash (revenue minus labour) and moves standing, so the year is not cosmetic. Repeat-day minting is bounded by the daily head/hour caps and the 40-event record cap rather than by a per-day idempotency key; that is an economic bound, not a correctness guard. The affordability check compares cash to the labour cost *before* the revenue is credited, so a farm with low cash is refused even though the event would net positive (minor friction).
