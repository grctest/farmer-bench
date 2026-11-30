# Gate 5 — Persistent (sprayers and application)

Residue, contamination, resistance, carryover, REI/PHI/withdrawal, wear, debt and damaged lots survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Lay-up stamps year-scoped; sprayer drain recorded per machine | `src/farmbench/tools/registry/machinery-logistics.ts` lay-up; `src/farmbench/engine/sprayer-hygiene.ts#drainSprayerForLayUp` |
| Registration/availability | Laid-up gate blocks spraying for stamped year | `src/farmbench/engine/machinery.ts` sprayer lay-up fields (`sprayerLayUp`, `laidUp`, `layUpYearIndex`) |
| Handler | Resistance and contamination factors read persisted stamps | `src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass`, `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor` (committed-artifact) |
| Engine mutation | Wear/hours accumulate with no silent reset | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Scheduler/Night caller | Night settlement preserves residue/contamination across ticks | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Per-machine/per-field residue keyed, not global | `src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue`, `#registerSprayer` |
| Observation/alert | Hygiene alerts re-derive from persisted residue | `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` (committed-artifact) |
| Recovery action | Cleanout and legal rinsate disposal transition persisted state | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`, `#disposeRinsate` |
| Buyer/disposal gate | Expired-stock efficacy persists via storage factor | `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor`, `#sprayEfficacyMultiplier` |
| Ledger/NAV settlement | Liabilities (fines, waste duty) survive snapshots and replay | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Holds.
Evidence class: source-verified.
