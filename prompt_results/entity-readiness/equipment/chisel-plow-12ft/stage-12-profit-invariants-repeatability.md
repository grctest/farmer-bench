# Stage 12: Profit, invariants and repeatability

Verdict: **Not verifiable** (source-only audit). Technical support is
source-verified; economic viability is not established.

Declared replay identity (not executed): seed
`farmer-bench-audit-chisel-plow-12ft`, ruleset `standard`, opening scenario
`default` (40-acre starting lease), horizon 365 days.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Purchase/diesel/depth work/maintenance/repair/lay-up post once | `machinery.ts:1267-1285`; scheduler fuel post; `machinery-system.ts:2746-2800`; `machinery-repair.ts:416`; `machinery-system.ts:2530-2545` | Balanced posting per event | source-verified |
| Ending NAV reconciles | `scoreFarmRun` `src/farmbench/engine/scoring.ts:1320`; machinery `814-817` | From persisted state | source-verified |
| Second-year persistence of condition/residue/compaction | `FieldState`/`MachineState` persisted fields; `field.compaction`, `residueKgHa`, `calibrationDays` | Fields persist; a second year was not executed | source-verifiable, not proven |
| Invariants, ledger, tick guards | `assertStateInvariants` `src/farmbench/engine/state/invariants.ts`; `postLedgerEntry` `src/farmbench/engine/ledger.ts`; `runTick` `src/farmbench/engine/tick.ts` | Contracts intact; not driven here | source-verified |
| Entity profitability | none | Not provable from one seed or a reference margin | not established |

## Technical vs economic

- Technical: supported end to end with the catalog-observation and cold-cap
  gaps in stages 1, 6 and 8.
- Economic: the plow relieves compaction and prepares a seedbed, but a wet pass
  can *raise* compaction, diesel and wear are real, and the used basis haircut is
  large. Whether a fixed-seed season profits needs the declared run; it was not
  executed.
