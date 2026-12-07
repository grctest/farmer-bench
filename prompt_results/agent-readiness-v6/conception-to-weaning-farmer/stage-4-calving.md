# Stage 4 — Calving

Trace dystocia risk, assisted birth, calf loss, dam health and recovery.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `manage_livestock action=assist_birth` (`assistBirthLivestock`, registry-livestock-husbandry.ts#assistBirthLivestock). |
| Reachable | Requires a herd inside the final-week assist window. |
| Executed | `dystociaAtCalving` (livestock-husbandry.ts:635) rolls a seeded draw against `dystociaRisk` (livestock-ration.ts:609). |
| Effective | Risk needs `breedingInputs.sireBirthWeightKg`; the tick writes it (`sireWeightKg || 45`, livestock-tick.ts:721). Outcomes: calf lost + dam -10 health, or dam needs vet (-5). |
| Observable/recoverable | Notices for unassisted dystocia and vet-needed calving (lines 670, 676); `damSideDystociaRisk` surfaced at foundation.ts:359. |
| Settled/durable | Birth/death movement rows (livestock-tick.ts:1830-1848); dam health persists. |
| Repeatable/economical | Assisted methods (`jack|vet|section`) charge fees. |

## Per-stage trace

- **Tool/schema:** `manage_livestock {action:'assist_birth', method:'jack'|'vet'|'section'}`.
- **Handler:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#assistBirthLivestock`,
  `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving`,
  `src/farmbench/engine/care.ts#damSideDystociaRisk`.
- **Engine mutation:** `head`, `daysSinceBirth`, `newbornHead`, `healthPct`,
  breeding status.
- **Scheduler/Night caller:** livestock tick (`advanceHerdForTick`,
  livestock-tick.ts:969-972).
- **Persisted state/invariants:** herd state; `assertLivestock`.
- **Observation/alert:** dystocia notices; due/risk alerts.
- **Ledger/NAV:** vet/section fees through the ledger.
- **Source symbol:** `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving`,
  `src/farmbench/engine/livestock-ration.ts#dystociaRisk`,
  `src/farmbench/engine/care.ts#damSideDystociaRisk`.
- **Evidence class:** source-verified.

## Notes

Unassisted calving uses the same persisted risk inputs (`sireBirthWeightKg`,
`avgWeightKg`) as the readout, so the readout and the roll share authority. The
assist window is the final week; due alerts are forecast-based (Stage 1).
