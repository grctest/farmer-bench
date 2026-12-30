# Prompt: The custom-hire operator (selling field services)

Audit report for `prompts/scenario-prompts/26-custom-hire-operator-farmer.md`, re-derived from the current tree on 2026-12-28 (source-only; no fixed-seed dispatcher probe).

## Verdict

**Partially functional** — the public surface exists and is reachable, but the end-to-end service loop is not correct or complete, and no runtime success is claimed.

- **Technical support:** partially functional. All stage tools are registered once, provider-visible and reachable; caps, once keys, persisted seams and invariant checks exist. However the neighbour work is executed on the operator's own field and harvests its own crop (F26-13), the operator's fleet never participates (F26-06), the posted-offer evidence gate is weaker than the sibling outlet (F26-09), zone-only stands throw into `HARNESS_ERROR` (F26-14), accepted field jobs leave orphan `custom_work` scheduled rows (F26-15), and no shipped 365-day driver exercises the loop (F26-26).
- **Economic result:** **not established**. Source arithmetic caps clean neighbour supply at ≈1.48M cents/year against per-acceptance crew cost of 5,000–35,000 and a ≤9,000 phase-capped revenue — at best break-even and structurally loss-making whenever capped. The only positive-margin path is the caller-priced wage-only `record_ancillary_income` mint (F26-18), which reaches the 4,000,000-cent season ceiling with no work.
- **Runtime:** not re-probed. No terminal ledger, NAV, invariants snapshot or scoring was produced.

## Evidence record

- Seed: not re-probed; code default `farmbench`; shipped persona seed `scenario-custom-hire-operator`.
- Ruleset: `realism_v1`.
- Opening scenario: `custom-hire-operator-year` (`src/farmbench/runner/scenario-library.ts:93-101`), driver `custom_hire_year`.
- Horizon: 365 days × 4 phases.
- Evidence classes: `source-verified` throughout; no `runtime-probed` or `committed-artifact` claims.

## Evidence summary

| Check | Result |
|---|---|
| Tool registry duplicates | 0 (526 tools) |
| Prompt source anchors resolved | 44 / 44 |
| Additional anchors resolved | 17 / 17 |
| Cited source files present | all |
| lat.md references resolved | 12 / 12 |
| Open findings | 24 (2 Critical, 5 High, 8 Medium, 9 Low) |
| Prior findings re-derived | F26-01 fixed; F26-02 reclassified Low |
| Runtime probe | not performed |

## Report contents

- [verification.md](verification.md) — anchors, context record, executed source-level checks, what was not verified
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions
- [01-orientation.md](01-orientation.md)
- [02-capital.md](02-capital.md)
- [03-booking.md](03-booking.md)
- [04-delivery.md](04-delivery.md)
- [05-revenue.md](05-revenue.md)
- [06-standing.md](06-standing.md)
- [07-profit.md](07-profit.md)

## Method

- Read the required `lat.md/` design docs (excluding `tests/`, `.cache/`, `plans/`, `deferred/`) plus root `README.md` and `CHANGELOG.md`.
- Re-derived every status from current source: `TOOL_REGISTRY` → provider schemas → `validateToolArgs`/`normalizeToolArgKeys` → `availableToolsForState` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/invariants.
- Module-level evaluation (read-only import) of the registry for duplicate/schema checks; pure calls of `validateToolArgs`. No tests, no live model, no dispatcher probe.
- No source, tests, catalogs, config or `lat.md/` files were modified.
