# Beekeeper-coordination-bloom-spray farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

## Scope and evidence basis

Renewed 2026-11-30 by current-source trace for prompt 36. Narrow lens and scope are unchanged from the prompt. No live model provider invoked; fixed seed `--seed 1` is the persona's planning seed.

**Evidence labels**

- `source-verified` — direct read of current `src/farmbench/...` symbol/line.
- `runtime-probed` — Node v26 TS-stripping probe executed (values in stage docs).
- `committed-artifact` — `lat.md/`, catalog JSON, or committed counterfactual lens.

## Verdict

**Renewed 2026-11-30: profitable coordination lens, persisted notice with real damage suppression and live colony passing are resolved. 4 findings remain (2 Medium, 2 Low): adjacency label vs geometry, boolean bee-hazard factor, undiscoverable sprayer prerequisite, field-wide notice protection.**

**Current open finding count: 4** (2 MEDIUM, 2 LOW). Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Spray windows/restrictions visible; notice prerequisite hard to discover. |
| 2. Application legality | [stage-2-application-legality.md](stage-2-application-legality.md) | `POLLINATOR` refusal enforced. Works. |
| 3. Off-target drift | [stage-3-off-target-drift.md](stage-3-off-target-drift.md) | Geometry computed but exposure gated by placement label. |
| 4. Colony poisoning | [stage-4-colony-poisoning.md](stage-4-colony-poisoning.md) | `spray_adjacent` hits health and honey gain. Works. |
| 5. Coordination | [stage-5-coordination.md](stage-5-coordination.md) | Notice is state-changing, not a no-op. Works; narrow preconditions. |
| 6. Standing and yield | [stage-6-standing-and-yield.md](stage-6-standing-and-yield.md) | Standing docked; bee-hazard factor passes live colonies but as a boolean. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed `coordinated` vs `sprayed` lens exists (priced proxy). |

## Previously reported, now resolved (no longer reproducing)

- **No profitable coordination season** — resolved: `lotLens('beekeeper-coordination-bloom-spray-farmer','coordinated','sprayed')` at `lifecycle-drivers-environmental.ts:883`. `committed-artifact`.
- **Notice-only no-op** — resolved: `notifyPollinators` writes a persisted `PollinatorNoticeRecord` (`sprayer-hygiene.ts:520-551`), and `pollinatorNoticeActive` suppresses drift health loss, `beekeeperFallout` standing hit and 25% fee dock (`bees.ts:995-997,1026-1056,1501-1521,1672-1686`). `source-verified`.
- **`beekeeperFallout` wired to live colonies** — resolved: applied at settlement with real coordination evidence. `runtime-probed` (`{standingHit:12, feeDockShare:0.25}` uncoordinated vs `{0,0}` coordinated).
