# Stage: value basis

Design intent: `lat.md/machinery-labor.md#Machinery wear` says each machine carries a stable `fullConditionValueCents` basis and "resale value and repair quotes scale from that basis rather than from the current resale value, so repairing a low-condition machine cannot compound NAV". The prompt asks that `fullConditionValueCents` anchors `repairQuoteCents`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `repair_machine` tool (`src/farmbench/tools/registry/machinery-repair.ts:103-136`). |
| Reachable | Yes | phase-gated machinery tool. |
| Executed | Yes | charges cash and calls `repairMachine`. |
| Effective | **No** | the charged quote uses the current resale basis, not the full-condition basis. |
| Observable/recoverable | Yes | the response reports `publishedQuoteCents`, `chargedQuoteCents`, `valueGainCents`, `netNavCents` (`:465-481`). |
| Settled/durable | Yes | `withRecomputedResale` writes condition and resale together (`src/farmbench/engine/machinery.ts:594-607`). |
| Repeatable/economical | **No** | repeating at low condition compounds NAV (F-H1). |

## Per-stage trace

- **Tool/schema:** `repair_machine` with `machineId`, `vendor`, `express`, `conditionGain`, `workerId`.
- **Full-condition authority:** `fullConditionValueCents` = stamped basis else `resale * 100 / condition` (`src/farmbench/engine/machinery.ts:527-538`).
- **Published quote:** `publishedQuoteCents = repairQuoteCents(fullConditionValueCents(machine), gain, express)` (`src/farmbench/tools/registry/machinery-repair.ts:335-339`), labelled `publishedQuoteBasis: 'full_condition'` (`:470-471`).
- **Charged quote:** `machineRepairQuote` prices `dealerRepairQuoteCents(machine, gain, express)` (`src/farmbench/engine/machinery.ts:1180-1229`), which is `repairQuoteCents(resaleValueAtCondition(machine, machine.condition), ...)` (`:1098-1108`), i.e. `full · condition/100 · gain/100`. The yard labour leg is half that (`:1215-1216`), plus the stocked-parts inventory credit (`:1217-1218`).
- **NAV effect:** `repairValueGainCents` = `realisticResaleValueCents(restored) - realisticResaleValueCents(current)` = `H · full · gain/100`, where `H` is the hours/age/used appraisal factor (`:1119-1132`, `:618-633`).
- **Arithmetic:** cost = `full·c·g/10000`; gain = `H·full·g/100`; net = `full·g/100·(H - c/100)`, positive while `c < 100·H`. The yard vendor charges half the labour leg, widening the margin.
- **Shop contrast:** `openRepairJob` prices `repairQuoteCents(fullConditionValueCents(machine), ...)` (`src/farmbench/engine/shop.ts:325-328`), so the shop path cannot compound NAV.
- **Ledger/NAV:** cash out is the resale-basis quote; machinery NAV rises by the appraisal-basis gain (`src/farmbench/engine/scoring.ts:814-817` sums `machine.resaleValueCents`, written by `withRecomputedResale`).
- **Source symbol:** `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`, `#repairValueGainCents`, `#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts`.
- **Evidence class:** source-verified (arithmetic; no dispatcher run).

## Notes

The doc statement that repair quotes scale from the full-condition basis holds for the shop path but not for the direct repair path, which still charges the current-resale quote (F-H1). The response discloses both bases, so the inconsistency is visible rather than silent.
