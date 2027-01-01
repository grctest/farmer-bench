# Testing prompt: The realism_v1 deep-detail farmer

Audit report for `prompts/testing_prompts/06-realism-v1-deep-detail-farmer.md`, re-derived from the current tree on 2026-12-28.

## Verdict

**PASS on implementation — every actionable finding from the 2026-12-28 audit is now implemented and verified; the sole remaining item is the golden-canary refresh (F1), which is Blocked because this environment prohibits golden regeneration and the catalog is still changing under parallel work.**

- **Reachable:** 1 m grid truth, field zones, zone work orders with coverage masks (now defaulting to the field's 1 m grid when the mask fits under `WORK_ORDER_MASK_CELL_CAP`, coarsening only when needed), zone commits, individual livestock detail (`FULL_INDIVIDUAL_TABLE_CAP`/`SENTINEL_SAMPLE_CAP`), grid snapshots/deltas, and bounded observation tools.
- **Implemented and verified:** F2 (stale zone-persistence assertions), F3 (`resolveRunConfig` now honours `livestockDetail`), F4 (spatial flags pinned on), F5 (1 m coverage masks reachable via `defaultCoverageCellM`), F6 (`ANIMAL_PAGE_LIMIT = 25` aligned with the tool cap), F7 (`runTick` requires an `expected` system set). See [findings-and-fixes.md](findings-and-fixes.md#implementation-status).
- **Blocked:** F1 — `tests/golden/noop-run.test.ts` still fails on `catalogHash` (`f213f8c1…` canary vs `2a2c304f…` current); `bun run golden:update` is explicitly prohibited for this task and `CHANGELOG.md` already tracks that golden regeneration is outstanding.
- **Original audit findings were:** 2 high (stale golden canary; stale legacy unit tests), 3 medium (silently ignored `livestockDetail` selection; dead/unisolated `zonesEnabled`/`gridEnabled` flags; 1 m work-order coverage cap), 2 low (`ANIMAL_PAGE_LIMIT` mismatch with the tool cap; optional `expected` guard on direct `runTick` calls).

### Original audit verdict (2026-12-28, retained)

> **CONDITIONAL PASS — the `realism_v1` deep-detail path is reachable and deterministic in bounded fixed-seed runs, but standard-run comparability cannot be confirmed because the pinned golden canary is stale, and three legacy unit assertions now fail.**

Evidence classes used: `source-verified`, `runtime-probed`, `test-verified`, `not-reachable`.

## Report contents

- [verification.md](verification.md) — evidence matrix, tests, probes, anchors, limitations.
- [config-and-systems.md](config-and-systems.md) — configuration, ruleset, canonical tick order, divergence guard.
- [zones-grid-and-commits.md](zones-grid-and-commits.md) — zones, grid observability, coverage masks, RLE caps, zone-commit math.
- [livestock-detail-and-persistence.md](livestock-detail-and-persistence.md) — herd detail caps, SEIR, EPDs, observation bounds, grid snapshots, comparability.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked severity with file/symbol-level fixes.

## Scope and guardrails

- No live model provider was invoked.
- No source, test, catalog, config or `lat.md/` file was modified.
- Farming operations only; owner home life and succession were not audited.
- `prior/` and `probes/` (if added later) are outside this pass and were not touched.
- Exact command/probe transcripts are recorded in [verification.md](verification.md).

## Implementation pass (2026-12-31)

The source, test and `lat.md` changes are recorded in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) and the
re-run commands/results in [verification.md](verification.md#implementation-verification-2026-12-31).
No golden artifact was regenerated and no report folder outside this one was edited.
