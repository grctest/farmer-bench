# Gate 7 — Recoverable at real cost

Care, ration correction, water waiting and structure replacement are reachable, bounded, charged once and do not erase history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_fish_pond` with `ration` `plan`/`under`/`over` is the only pond-recovery tool; no `wait_for_water`, `repair_pond` or `replace_pond` tool exists. | `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 669-697 |
| Registration/availability predicate | Tool phase `M/A/E`; engine refuses `UNKNOWN_ID`, `POND_NOT_STOCKED`, `WORKER_UNAVAILABLE` (enabling `hire_worker`). | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` lines 926-940 |
| Handler | Handler coerces unknown ration to `plan` and forwards the worker-gated care call; `code: 'OK'` returns the healed state. | `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 678-695 |
| Engine mutation | `healthPct = min(100, health + 10)`, `lastCareYearIndex/Day` stamped, `ration` replaced; lost `fingerlings`, `survivalPct`, `growthDays` and disposal debt are untouched. | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` lines 941-947 |
| Scheduler/Night caller | `caredRecently` (same year, `clock.day - lastCareDay <= 3`) gives `+3` health/night instead of `-2`, so care only buffers three nights. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 505-526 |
| Persisted state | Ration and care stamp persist; grade at harvest is recomputed from persisted health, so cure preserves rather than launders grade. | `src/farmbench/engine/animal-enterprises.ts#FishPondState`, `#fishGrade` |
| Observation/alert | `POND_CARE_DUE` and the `pond:<id>:health` alert (`manage_fish_pond`) disclose the enabling action; water shortage has no enabling tool on its notice. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 598-600; `src/farmbench/engine/observe-alerts.ts` lines 1421-1431 |
| Recovery action | Bounded gain `+10` health per paid call, capped at 100; `ration:'under'` halves future growth (0.5/day), `ration:'over'` adds stress. | `src/farmbench/engine/animal-enterprises.ts#careForFishPond`, `#advanceAquacultureNight` lines 515-550 |
| Buyer/disposal gate | Recovery cannot re-mint disposed fish: no tool adds fingerlings to a stocked pond and `stockFishPond` refuses `ALREADY_STOCKED`. | `src/farmbench/engine/animal-enterprises.ts#stockFishPond` lines 712-714 |
| Ledger/NAV settlement | Each call posts `POND_CARE_COST_CENTS (500)` debit `feed` / credit `cash`; there is no per-day or per-pond idempotency stamp, so a retried call charges and heals again. | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` lines 948-952; `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Implemented recovery is paid, bounded and history-preserving, but coverage is incomplete:

- **MISSING — water-wait / drought mitigation action.** A shortage can only be waited out via the next Night's weather; no public action curtails or augments supply.
- **MISSING — pond structure repair, rebuild or replacement action.** `buildFishPond` creates `condition: 100`/`resaleValueCents`, and no fish path ever mutates them or offers a replacement tool.
- **MISSING — idempotency key for repeated `manage_fish_pond` calls** (finding F-07).

Verdict: Partially functional
Evidence class: source-verified
