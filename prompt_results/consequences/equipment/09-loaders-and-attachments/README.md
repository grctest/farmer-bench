# Consequence audit — loaders and attachments

Static, source-first audit of `prompts/consequences/equipment/09-loaders-and-attachments.md`
against the current tree on 2026-12-28.

## Scope

Primary assets: `skid_loader` (30,000c, 5 L/h, 70 L tank, 0-day lead), `skid_loader_bucket`
(1.8 m, 0.8 T, 150,000c), `skid_loader_blade` (2.1 m, 1.2 T, 180,000c) and
`skid_loader_forks` (1.2 m, 1.0 T, 165,000c). All four catalog rows share `kind: loader`,
`capabilities: ["construct"]`, `mount: self_propelled` and `lead_time_days: 0`
(`src/farmbench/catalog/data/equipment.json`). Coupling paths: structures, infrastructure
assets (`ditch`, `culvert`, `lane`, `field_entrance`, `fence`, `gate`), fields/crops,
drainage, workers, neighbours, auction/resale, ledger and NAV.

## Run identity

| Dimension | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3` required; not executed — runtime not re-probed) |
| Ruleset | `standard` |
| Opening scenario | default (`buildStartingState`) |
| Observability / detail | `full` / livestock `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for infrastructure persistence |
| Field access | `realism_v1` zoned access (declared; zoned access not exercised) |

## Evidence classes

- **source-verified** — checked directly in the current `src/` tree and non-test `lat.md/`
  docs on 2026-12-28. This is the only evidence class used for new claims.
- **committed-artifact** — catalog JSON rows and existing test files inspected read-only.
- **historical** — prior `prompt_results/` and prior reports, cited only as leads.
- **runtime-probed** — none. No fixed-seed public-dispatcher probe was authorized or run;
  tests, lint, typecheck, `lat check` and providers were not run.

## Overall verdict

**Partially functional** — technical support. **Not re-probed** — economic result.

- **Technical support:** the machinery cores are implemented and have live callers:
  wear (`applyMachineWear`), weather/fuel/cold exposure, breakdown and forced downtime,
  `schedule_maintenance` / `runScheduledMaintenance`, `calibrate_equipment` (`tyres`),
  `lay_up_machine` / `unlay_machine`, repair/parts (`repair_machine`, `manage_shop`),
  fire (`rollMachineFireIgnition` → `applyMachineFireDamage` → `settleMachineFireLoss`
  → `settleMachineFireCleanup`), spill (`recordMachineSpill` → `settleMachineSpills`),
  resale/auction/NAV, and infrastructure night inspection/failure/runoff persistence.
  However, the loader-specific construct gate (attachment suitability, overload and tip
  hazard) is **not reachable from the public construct work-order path**, no loader
  certification can be earned, no loader tip/rollover incident or violation is ever
  recorded, purchased attachments receive phantom 70 L fuel tanks, and infrastructure
  construct work orders do not settle their condition gain at completion. Those are the
  gaps that keep this area from *Fully functional*.
- **Economic result:** not re-probed. The ledger/NAV lines are source-verified as present
  and once-keyed, but no fixed-seed dispatcher assertion of cash, receivables, liabilities
  or NAV was executed.

## Caveats

- The prompt's premise that the loader and its attachments have *opening instances*
  sharing `machineId`/`equipmentId` is **not supported**: `starting_fleet` in
  `equipment.json` contains 10 machines and none is a loader or attachment. All four ids
  must be bought or leased first.
- `createOperationWorkOrder` does not read `subTask` or `actualLoadT`; the
  `constructAttachmentGate` suitability/overload branch only runs when
  `order.effectData.subTask !== undefined`. Only `configure_machine` accepts those args.
- All findings are **source-verified** only. The runtime behaviour, economic totals and
  replay/idempotency proofs remain **unverified** until a fixed-seed public-dispatcher
  probe is authorized.

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) …
  [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

