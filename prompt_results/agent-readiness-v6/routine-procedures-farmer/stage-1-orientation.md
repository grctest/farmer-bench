# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are procedure history, species eligibility, due follow-ups, operator qualifications and next actions discoverable?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_herd_status` (`foundation.ts:282`), `get_welfare_report`, `get_observation`, `manage_workforce status` (`src/farmbench/tools/registry/workforce.ts#workforceToolEntries`) |
| Handler | `herdStatus` publishes procedures, welfare, care, withdrawal and bcs trend; `manage_workforce` publishes specialties and skill floors from `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` |
| Engine | `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` (published costs, min skill, complication rate, allowed species), `#ROUTINE_SAFETY_CERTIFICATION` (`livestock_safety`), `#ROUTINE_HUSBANDRY_SPECIALTY` (`stockperson`) |
| Persisted state | `herd.procedures`, `herd.procedureSequence`, `herd.treatments`, worker certifications |
| Observation/alert | procedure complications surface as withdrawal/treatment; `followUpDueDay` is **not** surfaced (RP-02) |
| Ledger/NAV | read-only |
| Invariant | `assertLivestock`, `src/farmbench/engine/state/invariants-extra.ts` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass for history/eligibility, partial for follow-ups; Settled n/a; Repeatable pass.
