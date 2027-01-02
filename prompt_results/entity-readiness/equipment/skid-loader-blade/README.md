# skid loader blade — FarmBench individual-entity audit

Prompt: `prompts/plan-prompt/equipment-40-skid-loader-blade.md`.
Audited entity: `skid_loader_blade` — "Skid loader blade", loader, T1, 2.1 m
working width, 180,000¢ new / 90,000¢ used / 4,800¢/month lease.

Audit date: 2026-12-29. Evidence is re-derived from the current `src/` and
`lat.md/` tree; no earlier audit report is used as evidence.

## Persona framing

- Seed: fixed `1` (any provider run in this audit would use seed 1).
- Ruleset: `realism_v1` (the sole ruleset).
- Opening scenario: standard `buildStartingState` — 40-acre starting lease,
  opening fleet, six structures at 60–80% condition.
- Horizon: 365 days × 4 phases (1,460 ticks).
- Agent loop: acquire the blade (new/used/lease), configure it to the skid
  loader, bind it to a `construct` structure work order, work the order,
  service/repair/lay it up, then resell it and read NAV.

## Verdict

**Functional** — the attachment is a real, distinct catalog machine with a
complete acquisition → configure → construct → wear → service → resale loop.
Both previously dishonest gates are now closed and verified by targeted tests:

- **EQ-C1 (Critical) — fixed:** construct condition gain is priced from the
  worked acres (`STRUCTURE_CONSTRUCT_GAIN_PCT_PER_ACRE = 0.25`, clamped to the
  per-order ceiling and the published 40-point annual cap) instead of a flat
  10-point grant. A 1-acre job restores 0.25 points; a 40-acre job restores 10.
- **BLF-H1 (High) — fixed:** `createOperationWorkOrder` stamps `subTask`,
  `actualLoadT` and `attachmentId` on a construct order (deriving a missing
  sub-task from the attachment's catalog `suitableConstructTasks`), so the
  loader suitability/overload gate is live on the public path
  (`WRONG_ATTACHMENT` / `LOADER_OVERLOAD`), and an accepted overload adds the
  published wear uplift in `applyMachineWear`.

Supporting findings also resolved: BLF-02/BLF-06 (provider schema admits
`sub_task` / `actual_load_t` on `configure_machine`), BLF-03 (fixed-seed
counterfactual published: a 40-acre construct arm nets +293,093¢ vs a
−64,050¢ blade-only arm), BLF-L1 (ownership-aware `enablingTool`) and BLF-L2
(documented 100 h yard cadence).

Technical support: working end to end in source (every stage has a real
tool → handler → engine mutation → observation → ledger/NAV path).

Economic result: **probed (fixed seed 1, source-level counterfactual)** —
blade-only round trip is −64,050¢ (180,000¢ buy vs 115,950¢ proceeds); one
priced 40-acre construct restores 10 condition points = +357,143¢ structure
NAV, so a careful arm nets +293,093¢. See `findings-and-fixes.md`.

## Evidence classes

- `source-verified` — read directly from the current tree.
- `committed-artifact` — a checked-in test or generated JSON asserts it.
- `runtime-probed` — none in this pass; no dispatcher, `bun test`, or provider
  run was executed.
- `historical` — prior report IDs, not current status.

## Report contents

- [01-identity-catalog.md](01-identity-catalog.md)
- [02-acquisition-distinctness.md](02-acquisition-distinctness.md)
- [03-configuration-mount.md](03-configuration-mount.md)
- [04-construction-work.md](04-construction-work.md)
- [05-field-conditions-wear.md](05-field-conditions-wear.md)
- [06-service-repair-layup.md](06-service-repair-layup.md)
- [07-observation-alerts.md](07-observation-alerts.md)
- [08-resale-nav.md](08-resale-nav.md)
- [09-failure-modes-recovery.md](09-failure-modes-recovery.md)
- [10-profit-invariants-repeatability.md](10-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
