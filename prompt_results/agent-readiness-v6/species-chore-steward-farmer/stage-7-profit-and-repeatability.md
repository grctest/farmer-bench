# Stage 7: Profit and repeatability — species-chore steward farmer

Evidence class policy: every claim below is **source-verified** (traced in current `src/` on 2026-11-27) or **committed-artifact** (prior report, lead only). No fixed-seed dispatcher probe was authorized or run; runtime behavior is **not re-probed**. Seed/ruleset/opening scenario/horizon of the design are recorded where documented (365-day horizon, four-phase day), but no run evidence is claimed. No `bun test`/check chain/provider was run.

## Verdict
Technical support: **Partially repeatable** — the same handler can be called on later days/years and interval stamps use absolute ordinals (`yearIndex*365+day`), so cross-year comparison is coherent. Economic viability: **Not verifiable** (no fixed-seed run).

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Absolute-day interval math survives year boundary | `choreOrdinal` `engine/species-husbandry.ts:46-49` | source-verified | pass |
| Repeat same tick fails safely | `PRECONDITION_FAILED` `:197-204`; `collect_eggs` per-day guard `:234-239` | source-verified | pass |
| Cost charged once per accepted call | `postLedgerEntry` `:347-363`; duplicate guard precedes posting `:197-207` | source-verified | pass |
| Egg economics bounded by lay | `dozens=min(floor(units/12), floor(layingHead*0.08))` `:264-268` | source-verified | pass |
| Health ceiling/guard rails | `min(100,...)` `:345`; `max(0,...)` in Night `:599-602` | source-verified | pass |
| 365-day fixed-seed run reaches terminal state | none — no probe performed | not re-probed | cannot claim |
| Seed-1/generic profitability | none — not consulted as proof | historical/committed-artifact | cannot claim |

## Complete trace
- **Repeatability**: stage stamps persist across ticks; Night decay is idempotent per phase (`clock.phase!=='night'` guard).
- **Guard paths**: unknown chore/ species mismatch/insufficient funds/dead guard/no active laying batch/withdrawal all return specific codes without mutation (`:184-207,243-275,287-296`).
- **Settlement**: cash from ledger balance; NAV via `engine/scoring.ts#scoreFarmRun` + `livestockNavValueCents`.
- **Economics**: each chore is a net cash cost (`costCents` 700–1800) with only indirect health/production payoff; net persona profitability requires a run and is **not established** here.
