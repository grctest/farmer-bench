# Stage 4 — Header and rocks

Header: `headerId` on `harvest_field` or `configure_machine`; rock trap via the
`RockTrapState` seam.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Partial | source-verified | `headerId` schema `src/farmbench/tools/registry/field-work.ts:638-640`; no tool sets `rockTrap.engaged` (grep: only reads in `src/farmbench/engine/crop-completion-harvest.ts:859-861,1137`) |
| Reachable | Partial | source-verified | header can be chosen; rock trap only if opening machine state already engaged it |
| Executed | Pass | source-verified | `headerCompatibilityForCrop` `src/farmbench/engine/application-constraints.ts`; `headerMismatchAtOrder` `src/farmbench/engine/harvest.ts:483-498` |
| Effective | Pass | source-verified | mismatch priced in `harvestToInventory` `src/farmbench/engine/harvest.ts:842-849`; rock damage `rockIngestionOutcome` `src/farmbench/engine/harvest.ts:517-528` |
| Observable | Pass | source-verified | `IMPLEMENT_INCOMPATIBLE` + `enablingTool: configure_machine`; rock downtime sets `readyTick`/`outOfService` |
| Settled/durable | Pass | source-verified | `applyHarvestDowntime` `src/farmbench/engine/harvest.ts:538-567`; `ROCK_INGESTION_DAMAGE_CENTS` 25,000 |
| Repeatable | Partial | source-verified | trap engagement cannot be toggled by the agent |

## Trace

- Registration: `configureMachineToolEntry`
  `src/farmbench/tools/registry/machinery-configure.ts:37`.
- Handler: header scope refused at order creation unless `mismatchOverride`
  (`registry-work-order-harvest.ts:412-443`); mixed-crop zones must split
  (`:830-844`).
- Engine mutation: priced mismatch applies 18% field loss + 5% dockage
  (`src/farmbench/engine/harvest.ts:437-468`); rock ingestion posts damage and
  2 days downtime (`:500-528`).
- Scheduler/Night: downtime cleared by `completeReadyRepairs` in the machinery
  Night pass (`src/farmbench/engine/machinery-system.ts`).
- Persisted state: `machine.rockTrap` (`src/farmbench/engine/state/land-state.ts:82`),
  `readyTick`, `outOfService`, `workshopJobId`.
- Observation: refusal data names the enabling tool.
- Ledger/NAV: rock damage debits repairs/cash; machine condition feeds NAV.
- Source symbols: `src/farmbench/engine/harvest.ts#rockIngestionOutcome`,
  `src/farmbench/engine/harvest.ts#headerMismatchOutcome`.

Stage verdict: **partially functional** — header path works; rock avoidance is
not an agent-reachable loop (finding H1).
