# Root-crop storage specialist audit (potatoes and sugar beets)

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", 365-day horizon. Source-only audit; runtime behavior **not re-probed** (no dispatcher probe authorized).

## Overall verdict

**Partially functional -> Partially functional** (re-verified against current source; no change warranted). The root-lot lifecycle is technically wired end to end: root lots harvest into `cwt`/`t`/`short_ton`, store through `store_root_crop` into a funded root structure, decay at Night through the single writer `advanceStoredCropQuality`, and sell through weight-unit-aware spot/direct paths. But the storage entry point trusts caller-supplied clamp regime and cellar temperature/humidity, and its default clamp hold can be refused for early harvests, so the "protected/warm/wet/frozen" quality model and the paid clamp-protection path are not enforced.

- Technical result: **Partially functional** (core loop present; caller-trusted storage economics and a default-hold refusal defect).
- Economic result: **Not established** (no fixed-seed 365-day run was executed; source cannot prove persona profitability).

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 2 |
| Medium | 2 |
| Low | 2 |

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

1. [Orientation](stage-1-orientation.md) — overview, not part of the seven-gate ledger.
2. [Acquisition and planting](stage-2-acquisition-planting.md)
3. [Tending](stage-3-tending.md)
4. [Harvest](stage-4-harvest.md)
5. [Cure and store](stage-5-cure-store.md)
6. [Sale](stage-6-sale.md)
7. [Profit and repeatability](stage-7-profit-repeatability.md)

## Evidence basis

- Source under `src/farmbench`, read directly (`read`/`grep`), scoped to relevant modules.
- Design docs under `lat.md/` (non-test) plus `README.md`/`CHANGELOG.md`.
- No tests, check chain, model provider, or lat CLI were run. Committed artifacts are dated evidence, not runtime proof.
- Documented map entries `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are **absent** from the tree; this is recorded as a documentation-drift note (Low) in findings, not as a source defect.

## Enhancement pass

Verdict: `Partially functional -> Partially functional`. Counts: confirmed 5, corrected 1
(F24-02 scope also covers caller-trusted `ventilationOn`), invalidated 0, new 0. Runtime not
re-probed. See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).
