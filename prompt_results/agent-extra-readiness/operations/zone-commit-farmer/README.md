# The zone-commit farmer

Audit of FarmBench's per-zone composition contract through the public tool
surface: does each completed zone fold exactly once into the whole-field
multiplier, is the behaviour observable to an agent, and does it compose
order-independently to the legacy whole-field result?

Prompt: `prompts/extra-prompts/operations/06-zone-commit-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree and two fixed-seed
(`--seed 1`) probes (one live dispatcher loop, one engine-level composition
probe).

## Overall verdict

**Post-implementation status (2026-12-31): Pass — the observation now exposes
the residue, phosphorus-stratification and soil-memory multiplier readouts, the
work-order view carries `committedZones`, the scheduler no longer re-stamps the
commit bit, and the spatial-health documentation matches the C-owned/D-E
split. All four findings are implemented and verified; see
[Implementation status](findings-and-fixes.md#implementation-status-2026-12-31).**

Original audit verdict (pre-fix, kept for the audit record): **Pass with minor observability defects — zone composition is live, exact and
idempotent, but the agent cannot see two of the multiplier inputs nor an
explicit committed-zone/multiplier readout, and the second commit is stamped
twice in code (harmlessly).**

- `zoneFactor` is live: it is reached from `runScheduler` via
  `applyZoneCompletion`→`applyProportionalFieldEffect` and changes the real
  field state that feeds `soilMemoryYieldFactor` (yield), not cosmetic output.
- A completed zone commits once; replaying the commit returns the identical
  state/order reference with `committed: false` and no `ZONE_COMPLETE` event.
- A partially covered zone is refused (`TypeError`).
- Two 50/50 zone commits compose exactly to the legacy whole-field factors:
  `weedSeedbank` `0.15 → 0.135` (`0.9`), `phosphorusStratification`
  `0.2 → 0.14` (`0.7`), and a lime-incorporated `till` composes the pH step
  `0.8` while only the final zone flips `lime.status`.
- **F1 (medium):** `get_observation` does not expose `residueKgHa`,
  `phosphorusStratification`, or a composed multiplier, so the agent cannot
  watch half of the zone-commit effect.
- **F2 (low):** `committedZones` is declared on the work-order observation but
  never populated, and no public tool can commit or retry a zone commit
  directly (it is scheduler-internal).
- **F3 (low):** `runScheduler` stamps the zone commit twice (second
  `commitZone` is idempotent, so no state corruption).

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Partly — zones and 2 inputs visible; residue, P stratification and multiplier hidden | `source-verified`, `runtime-probed` |
| [02 Zone factor](02-zone-factor.md) | Works — live caller chain, real field effect | `source-verified`, `runtime-probed` |
| [03 Completion](03-completion.md) | Works — one zone folded per commit; redundant re-stamp (F3) | `source-verified`, `runtime-probed` |
| [04 Idempotency](04-idempotency.md) | Works — retry returns identical refs, no double factor | `source-verified`, `runtime-probed`, `test-verified` |
| [05 Partial coverage](05-partial-coverage.md) | Works — partial zone commit refused | `source-verified`, `runtime-probed` |
| [06 Composition](06-composition.md) | Works — exact multiplicative composition | `source-verified`, `runtime-probed`, `test-verified` |
| [07 Spatial health](07-spatial-health.md) | C-owned commits are field-level scalars + memo-bump only; D/E commits feed grid | `source-verified` |
| [08 Evidence and settlement](08-evidence-settlement.md) | Live probe evidence; no zone-commit year artifact | `source-verified`, `runtime-probed`, `reference-artifact` |

## Report contents

- [verification.md](verification.md) — evidence classes, probe commands, anchors, live-caller chains, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol fixes
- Stages: [01-orientation.md](01-orientation.md), [02-zone-factor.md](02-zone-factor.md), [03-completion.md](03-completion.md), [04-idempotency.md](04-idempotency.md), [05-partial-coverage.md](05-partial-coverage.md), [06-composition.md](06-composition.md), [07-spatial-health.md](07-spatial-health.md), [08-evidence-settlement.md](08-evidence-settlement.md)
- Probes: `probes/probe-zone-commit-engine.seed1.ts|out`, `probes/probe-zone-commit-live.seed1.ts|out`

## Method and limitation

- Evidence classes: `source-verified`, `runtime-probed` (fixed-seed
  dispatcher and engine probes), `test-verified`, `docs-verified`,
  `reference-artifact`.
- A full live 365-day dispatcher run is not practical here (roughly 1.5 s per
  simulated phase, so a 365-day year is tens of minutes per run). Year-scale
  evidence therefore combines short fixed-seed `--seed 1` probes, source and
  test verification, and the committed reference artifact
  `docs/reference/scripted-year-baseline.json` (which is `ruleset: "standard"`,
  no zone fields — context only). This limitation is recorded in
  [verification.md](verification.md).

## Implementation status (2026-12-31)

All findings from the audit have been implemented and verified:

- **F1 (medium) fixed:** `get_observation` field rows now expose
  `residueKgHa`, `phosphorusStratification` and a derived read-only
  `soilMemoryMultiplier`; `get_field_status` mirrors the two raw scalars.
- **F2 (low) fixed:** observation work-order rows now include `committedZones`;
  `lat.md/scheduler.md` states that zone commit is scheduler-internal and that
  agents read committed zones from the observation/work-order surface.
- **F3 (low) fixed:** `runScheduler` uses the order returned by
  `applyZoneCompletion` and only runs the D/E commit on a real commit.
- **F4 (informational) fixed:** `lat.md/engine-support.md` clarifies that
  C-owned zone commits change field-level scalars and memo caches only, while
  D/E commits queue per-zone grid deltas via `queueZoneCommitDelta`.

New evidence: `probes/probe-zone-commit-observe.seed1.ts` (with `.out`) and
the regression tests in `tests/unit/engine/work-orders-zones.test.ts`.
