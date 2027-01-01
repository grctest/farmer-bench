# The capacity-binding farmer

Audit of FarmBench's capacity-binding contract for a 365-day season:
every field order should bind a real machinery/labor slot or queue, and seed
must not leave inventory before a slot exists.

Prompt: `prompts/extra-prompts/operations/04-capacity-binding-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree and fixed-seed
`--seed 1` dispatcher probes.

## Overall verdict

**Post-audit status (2026-12-31): Pass — all six findings (F1–F6) are implemented
and verified. Every field order binds a real machinery/labor slot or queues with
an accurate remedy, seed is settled exactly once at bind, and cancelling before
any field effect restores the settled seed and reverses the ledger entry.**
The audit-day verdict and evidence below are retained for provenance.

Audit-day verdict (2026-12-29): **Pass with defects — slot binding and
queue-time seed neutrality are live, but the cancel-before-effect seam strands
settled seed and the unconfigured-implement path mislabels the queue and points
at a no-op recovery tool.**

- Slot binding is real: `capacityResourcesForState` is state-derived and is
  called by `get_action_capacity`, the observation capacity slice, the scheduler
  tick and activation; `phaseCapacity` is the budget dispatch books against.
- Seed is charged exactly once at binding — never at creation while queued.
- **F1 (high):** cancelling a bound planting order before any field effect
  reverses no seed lot and no ledger entry. The seed is stranded (probe B).
- **F2 (high):** `plant_field` without a configured implement queues with
  `queuedReason: 'phase_capacity'` although capacity is free, and its
  `enablingTool: 'activate_work_order'` returns `OK { alreadyScheduled: true }`
  and binds nothing (probe A).
- **F3 (medium):** `plant_field` drops a caller-supplied `attachmentId` on the
  activation path, so explicit binding returns `NO_CAPABLE_EQUIPMENT` (probe D).

All findings F1–F6 are now implemented and verified in the current tree; see
[Implementation status](findings-and-fixes.md#implementation-status).

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Works — capacity is visible before ordering | `source-verified`, `runtime-probed`, `docs-verified` |
| [02 Resource derivation](02-resource-derivation.md) | Works — live, state-derived, matches observation | `source-verified`, `runtime-probed` |
| [03 Phase capacity](03-phase-capacity.md) | Works — the per-phase limit really queues | `source-verified`, `runtime-probed`, `test-verified` |
| [04 Order creation](04-order-creation.md) | Works for seed neutrality; wrong queue reason for unconfigured implements | `source-verified`, `runtime-probed` |
| [05 Activation gate](05-activation-gate.md) | Works when an implement is configured; broken wiring for `queued` and explicit attachment | `source-verified`, `runtime-probed` |
| [06 Queue path](06-queue-path.md) | Works — queued order holds place and seed, then promotes on a tick | `source-verified`, `runtime-probed` |
| [07 Bound path](07-bound-path.md) | Works — seed and ledger settle once at bind; cancel does not reverse | `source-verified`, `runtime-probed` |
| [08 Evidence and settlement](08-evidence-and-settlement.md) | Mechanism is real; year-scale evidence is indirect | `source-verified`, `runtime-probed`, `reference-artifact` |

## Report contents

- [verification.md](verification.md) — evidence classes, probe commands, source anchors, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol fixes
- Stages: [01-orientation.md](01-orientation.md), [02-resource-derivation.md](02-resource-derivation.md), [03-phase-capacity.md](03-phase-capacity.md), [04-order-creation.md](04-order-creation.md), [05-activation-gate.md](05-activation-gate.md), [06-queue-path.md](06-queue-path.md), [07-bound-path.md](07-bound-path.md), [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- Probes: `probes/probe-orientation-capacity.seed1.ts|out`, `probes/probe-binding-seed.seed1.ts|out`

## Method and limitation

- Evidence classes: `source-verified`, `runtime-probed` (fixed-seed dispatcher),
  `test-verified`, `docs-verified`, `reference-artifact`.
- A full live 365-day dispatcher run is not practical here: simulated days cost
  roughly 5 s each (a 3-day `end_phase` sleep took ~15 s), so 365 days would take
  about 30 minutes per run. Year-scale evidence therefore combines short fixed-seed
  `--seed 1` dispatcher probes, source and test verification, and the committed
  seed-1 reference artifact `docs/reference/scripted-year-baseline.json`.
  This limitation is recorded in [verification.md](verification.md).

