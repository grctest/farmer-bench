# Stage 4 - Honey taint

**Agent goal:** smoke affects honey grade or honey lots, or taint is absent.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=clean_storage` / `ventilate_storage`, harvest, grade |
| Registration / availability | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1465` |
| Handler | `settleApiaryWinterAndStorage` (`src/farmbench/engine/bees-winter-storage.ts:14`) |
| Engine mutation | `smokeTaintPct` accumulates on smoky days, is mitigated by clean storage, and feeds grade |
| Scheduler / Night caller | apiary TickSystem every tick |
| Persisted state / invariants | `smokeTaintPct`, `smokeTaintMitigationPct` |
| Observation / alert | `apiary:smoke` alert; `smokeTaintPct` in quality/observation |
| Ledger / NAV | clean storage debits `storage`; taint lowers lot value at harvest |
| Source symbol | `src/farmbench/engine/apiary-quality.ts:78` (`smokeHoneyTaintRisk`), `:160` (grade penalty) |
| Evidence class | source-verified |

## Trace

When the smoke index reaches the onset (55), taint rises by `smokeHoneyTaintRisk(index, 1)`
(`src/farmbench/engine/bees-winter-storage.ts:94`), capped at 100, with an extra small health debit.
`honeyGrade` downgrades A to B at any taint, A/B to C above 8, and to `processing` at >= 25
(`src/farmbench/engine/apiary-quality.ts:160`), with price multipliers 1/0.9/0.72/0.4.
`clean_storage` removes 25 percentage points and charges 1,200c
(`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1473`). Harvest carries the taint
into the lot grade (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:257`).

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: yes.
- Effective: yes - grade and price fall.
- Observable/recoverable: alert + clean storage.
- Settled/durable: persisted on the colony and the harvested lot.
- Repeatable/economical: mitigation is paid but bounded (25/tick action).

**Verdict: fully functional.**
