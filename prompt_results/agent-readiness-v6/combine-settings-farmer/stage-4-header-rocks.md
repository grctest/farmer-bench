# Stage 4 - Header and rocks

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tools | `configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts:37`, `M/A/E`), `harvest_field headerId` (`field-work.ts:645`) |
| Header resolution | `registry-work-order-harvest.ts:401-445` (unknown header -> `UNKNOWN_ID`; catalog crop scope and machine match) |
| Refusal | `headerMismatchAtOrder` (`src/farmbench/engine/harvest.ts:483-505`) -> `IMPLEMENT_INCOMPATIBLE`, `enablingTool: configure_machine` |
| Priced override | `mismatchOverride`/`mismatch_override` sets `effectData.headerMismatch` (`registry-work-order-harvest.ts:430-445,483-505`) and `headerMismatchOutcome(false, price)` prices 18% field loss + 5% dockage (`harvest.ts:454-...`, consumed at `harvest.ts:844`) |
| Rock trap | `rockIngestionOutcome` (`harvest.ts:517-540`) with `effectData.rockTrapEngaged`, machine trap, or field stone load (`crop-completion-harvest.ts:858-866`) |
| Rock damage/downtime | `applyHarvestDowntime` (`harvest.ts:540-566`): `outOfService`, `partsStatus: 'ordered'`, `workshopJobId`, `readyTick` |
| Recovery | machinery Night `completeReadyRepairs` (`machinery-system.ts:272,1071`) |

## Header mismatch reality

- An incompatible header is refused at order creation, so the priced mismatch
  branch is only reachable with an explicit `mismatchOverride` acknowledgement.
  `headerMismatchOutcome` is therefore live only as the priced override, not as
  the default path. The prior V32-03 header-mismatch finding is resolved in
  current source.
- Machine power/capability is enforced at activation
  (`activateOperationWorkOrder`, `IMPLEMENT_INCOMPATIBLE` / `NO_CAPABLE_EQUIPMENT`
  with `enablingTool: configure_machine`, `registry-work-orders.ts:2561-2597`).
- Switch time: machine binding is exclusive per order; no explicit header
  switch-time charge was found in the harvest path (observation, not a defect).

## Rocks

- Trap engaged (order effect, machine trap state, or no stone load) prices zero
  damage (`harvest.ts:531-534`).
- Ingestion without a trap posts the `ROCK_INGESTION_DAMAGE_CENTS` bill and
  two days of downtime (`harvest.ts:507-540`) through the machinery seams the
  Night pass later clears, so later availability is real.

## Stage verdict

**Fully functional (source-verified).** Header scope is enforced by default,
mismatch is priced only on explicit override, and rock ingestion has a real
damage + downtime + recovery loop.
