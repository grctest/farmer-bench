# NPC-competitor benchmark farmer - agent-readiness v6 audit

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Competitors are scripted actors with no access to live farm state, agent seed or private archives. No dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified** against current `src/farmbench`.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** The arena opens from catalog state, advances once per day, books shared elevator slots that really gate deliveries, and reports relative rank beside the farm without touching the official score. NPC contractor-capacity contention is only published: the shared-pool helper has no production caller in the booking path.
- **Economic viability: Not established.** No fixed-seed 365-day run was executed.

Finding counts: Critical 0, High 1, Medium 0, Low 1.

## Index

| Document | Scope |
| --- | --- |
| [01-opening.md](./01-opening.md) | Stage 1: opening economics and booked units seed once |
| [02-tick.md](./02-tick.md) | Stage 2: arena advances once, no double booking |
| [03-contention.md](./03-contention.md) | Stage 3: agent slots/hours shrink under NPC booking |
| [04-choice.md](./04-choice.md) | Stage 4: route around contention with an enabling tool |
| [05-reporting.md](./05-reporting.md) | Stage 5: relative rank disclosed, kept off the board |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings, fixes, regression scenarios |
| [verification.md](./verification.md) | Verified/not verified, queries, environment |

## Prior-audit state

The prompt's guard says the live tick, elevator-slot contention and official-score separation are resolved; current source confirms all three. F109-01 (contractor contention not applied) is confirmed below as NPC-01. F109-02 (two `DAILY_RETURN_BPS` tables) is not present in current source: there is one canonical table in `competitor-arena.ts`, re-exported by the runner and validity modules.
