# Testing prompt: The realism_v1 deep-detail farmer

Audit report for `prompts/testing_prompts/06-realism-v1-deep-detail-farmer.md`, re-derived from the current tree on 2026-12-28.

## Verdict

**CONDITIONAL PASS — the `realism_v1` deep-detail path is reachable and deterministic in bounded fixed-seed runs, but standard-run comparability cannot be confirmed because the pinned golden canary is stale, and three legacy unit assertions now fail.**

- **Reachable:** 1 m grid truth, field zones, zone work orders with coverage masks, zone commits, individual livestock detail (`FULL_INDIVIDUAL_TABLE_CAP`/`SENTINEL_SAMPLE_CAP`), grid snapshots/deltas, and bounded observation tools are all live and exercised.
- **Deterministic:** two same-seed runs produced identical state hashes and grid live checksums over 8 phases; the single-mode determinism unit suite passed (6 phases, 3 seeds).
- **Blocked:** `tests/golden/noop-run.test.ts` fails on `catalogHash` (and therefore `initialStateHash`/canary hashes) against the committed canary; see [findings-and-fixes.md](findings-and-fixes.md).
- **Findings:** 2 high (stale golden canary; stale legacy unit tests), 3 medium (silently ignored `livestockDetail` selection; dead/unisolated `zonesEnabled`/`gridEnabled` flags; 1 m work-order coverage cap), 2 low (`ANIMAL_PAGE_LIMIT` mismatch with the tool cap; optional `expected` guard on direct `runTick` calls).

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
