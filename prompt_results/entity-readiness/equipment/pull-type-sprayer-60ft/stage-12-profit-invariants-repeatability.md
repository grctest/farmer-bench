# Stage 12: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only audit). Technical support is
source-verified; economic viability is not established.

Declared replay identity (not executed): seed `farmer-bench-audit-sprayer-60ft`,
ruleset `standard`, opening scenario `default` (40-acre starting lease), horizon
365 days.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Purchase/chemicals/calibration/maintenance/repair/lay-up post to the ledger | `machinery.ts:1267-1285`; `crop-operations.ts:925-980`; `machinery-system.ts:2746-2800`; `machinery-repair.ts:416`; `machinery-system.ts:2530-2545` | One balanced posting per event | source-verified |
| Crop protection achieved is priced | `sprayControlRecently` → `fieldPestQuality` → yield; harvest grade | Wired, but magnitude is seed/state dependent | source-verified (wiring) |
| Over-application/overlap cost is real | extra chemical `crop-operations.ts:884-925`; cash waste `machinery-system.ts:1294-1324` | Yes | source-verified |
| Ending NAV reconciles | `scoreFarmRun` `src/farmbench/engine/scoring.ts:1320`; machinery `814-817` | Derived from persisted state | source-verified |
| Second-year persistence of condition, calibration date, residue | `MachineState` and sprayer-hygiene records persist; `assertDrinkingWaterCompatibility` style invariants | Fields are persisted state; a second year was not executed | source-verifiable, not proven |
| Invariants, ledger, tick guards | `assertStateInvariants` `src/farmbench/engine/state/invariants.ts`; `postLedgerEntry` `src/farmbench/engine/ledger.ts`; `runTick` `src/farmbench/engine/tick.ts` | Contracts intact; not driven here | source-verified |
| Entity profitability | none | Not provable from one seed or a reference margin | not established |

## Technical vs economic

- Technical: supported end to end in source with the gaps in stages 4, 5, 6, 8
  and 10.
- Economic: the 7 ac/h boom covers ground, but the 180-day calibration clock,
  chemical cost at an over-applied rate and the used-basis haircut all cut
  margin. Whether a fixed-seed season is profitable needs the declared run;
  it was not executed in this batch.
