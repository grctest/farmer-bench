# Stage 7 — Daily chores (`careForFishPond`)

**Verdict: Partially functional.** Care costs 500¢ and improves pond state; it does not bind a qualified worker. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `POND_CARE_COST_CENTS = 500` | `src/farmbench/engine/animal-enterprises.ts:108` | source-verified |
| `careForFishPond` charges once and raises health +10, stamps care date, sets ration | `animal-enterprises.ts:910-970` | source-verified |
| `CARE_TASK_SPECS.pond` exists | `src/farmbench/engine/care.ts:19-35`, `:54-135` | source-verified |
| No `workerAvailable` call in `careForFishPond` | `animal-enterprises.ts:910-970` (absence) | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_fish_pond action=care(ration)` with `ration` ∈ plan/under/over; no worker id required.
- **Handler.** Posts `feed`/`cash` 500¢ once, sets `healthPct`, `lastCareYearIndex/Day`, `ration`, emits `POND_CARE` notice.
- **Night caller.** `advanceAquacultureNight` checks care recency (≤3 days) for +3 health; overdue emits `POND_CARE_DUE`.
- **State + invariants.** `lastCare*` and ration persist; no double charge on rejection.
- **Observation / alert.** Care-due notices name `manage_fish_pond`.
- **Ledger / NAV.** 500¢ posted once; skipped care remains recoverable.
- **Exact source symbols.** `careForFishPond` `animal-enterprises.ts:910`; `POND_CARE_COST_CENTS` `:108`; `CARE_TASK_SPECS` `care.ts:54`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- **FP-02 (Medium):** `CARE_TASK_SPECS.pond` is not consumed by this handler and no qualified worker is bound; the cost is charged but capacity is not guaranteed.
- Care changes survival/growth trajectory via `caredRecently` at Night. Pass.
