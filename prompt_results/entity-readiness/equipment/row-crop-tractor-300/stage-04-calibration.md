# Stage 04 — Settings and calibration

## Stage question

Can the agent calibrate tyres and a paired implement, does an overdue paired implement change a persisted outcome, and does configure record the implement?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `calibrate_equipment` |
| Reachable | Pass | source-verified | Applicable kinds from catalog kind |
| Executed | Pass | source-verified | Stamp and worker hours |
| Effective | Pass | source-verified | Overdue planter changes stand; tyres change burn |
| Observable & recoverable | Pass | source-verified | Notices |
| Settled & durable | Pass | source-verified | Stamp persisted |
| Repeatable & economical | Pass | source-verified | Re-arms |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Kinds/intervals | `src/farmbench/engine/calibration.ts:47-60, 84-99` | source-verified | planter 365, tyres 365 |
| Applicable | `src/farmbench/tools/registry/machinery-logistics.ts:92-105` | source-verified | tractor/planter |
| Stamp | `machinery-logistics.ts:271-303` | source-verified | Confirmed |
| Planter outcome | `src/farmbench/engine/crop-completion.ts:909-941` | source-verified | Population/quality |
| Seed error | `calibration.ts#planterSeedErrorPct` (`:335-338`) | source-verified | Confirmed |
| Emergence | `calibration.ts#unevenEmergencePenaltyPct` (`:205-211`) | source-verified | Confirmed |
| Overlap | `calibration.ts#overlapWastePct` (`:359-362`) | source-verified | Spray/RTK |
| Tyre burn | `calibration.ts#tyreFuelUpliftPct` (`:364-371`) | source-verified | 8% |
| Notice | `src/farmbench/engine/machinery-system.ts:1264-1277, 1401-1411` | source-verified | Confirmed |
| Configure persists | `src/farmbench/tools/registry/machinery-configure.ts:514-560` | source-verified | Confirmed |

## Full trace

- Tool: `calibrate_equipment`, `configure_machine`.
- Handler: applicability, gates, stamp.
- Engine: calibration consequences at Night; crop completion consumes planter stamp.
- Observation: status/notices.
- Ledger / NAV: labour pay only.
- Invariants: stamp map.

## Source-verified specifics and gaps

- A 300 hp tractor is most likely paired with a large planter; the same 365-day planter clock applies regardless of tractor power.
- No runtime probe.
