# Storage → drying → sale-grade single gate (FarmBench seam audit)

Audit of `prompts/plan-prompt/seams-05-storage-drying-sale-grade-single-gate.md`, re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.

## Verdict

**Partially functional** — the bin-mixing, Night decay, drying, ticket and NAV chain is implemented and wired to live callers, but the seam is not fully closed: `settle_specialty_contract` bypasses the shared `effectiveGradeForLot` grade gate and the food-safety quarantine gate (F1), and the already-paid drying credit is not applied at every outlet and is not consumed once (F2).

- Technical support: **partially functional** — 5 of 5 stages present; stage 4 (single grade gate) fails at one outlet, and the drying-credit reconciliation fails across outlets.
- Economic result: **not re-probed**. Source trace establishes defects and impossibilities only; no fixed-seed dispatcher probe was executed, so no runtime profitability claim is made.

## Audit lens

Recorded for any evidence that would later be probed (no runtime probe was run in this pass):

- Seed: `seam05-audit-20261229`
- Ruleset: `standard`
- Opening scenario: mature corn stand harvested wet (~20% moisture, US No. 2) into an empty bushel bin; no owned dryer (provisional 500 bu/h dryer/fan); enough cash for drying fuel and fee.
- Horizon: one 365-day year, 4 phases/day, 1,460 ticks; settled at Night boundaries and the year rollover.
- Fixed state used for reasoning only; all claims below are `source-verified`.

## Evidence summary

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled/durable | Repeatable |
|---|---|---|---|---|---|---|---|
| 1 Bin truth | yes | yes | yes | yes | yes | yes | yes (dry→wet spread once) |
| 2 Storage decay | yes | yes | yes | yes | yes | yes | yes (single Night writer) |
| 3 Drying authority | yes | yes | yes | yes | yes | yes | partial (prepaid credit, F2) |
| 4 Single grade gate | yes | yes | yes | **fails at `settle_specialty_contract` (F1)** | partial | partial | partial |
| 5 Settlement | yes | yes | yes | yes | yes | yes | partial (F2 double-credit) |

## Findings (detail in [findings-and-fixes.md](findings-and-fixes.md))

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | High | OPEN | `settle_specialty_contract` reads persisted `lot.grade` instead of `effectiveGradeForLot` and passes `foodSafety:false`, so a heating/wet lot (and a quarantined lot) can settle at a better grade/price than spot and elevator. |
| F2 | Medium | OPEN | Already-paid drying fee (`dryingFeePaidCents`) is credited only in `settle_elevator` and the `sell_spot` elevator path; co-op delivery re-charges it, and the credit is never consumed, so repeated partial sales can re-claim it. |
| F3 | Low | OPEN | Stage-2 wording assumes `advanceStoredCropQuality` rewrites grain temperature; in source grain temperature is stamped at bin entry and not advanced at Night. |

## Report contents

- [verification.md](verification.md) — symbol anchors, file/line evidence and method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fix and positive/negative regressions
- [stage-1-bin-truth.md](stage-1-bin-truth.md)
- [stage-2-storage-decay.md](stage-2-storage-decay.md)
- [stage-3-drying-authority.md](stage-3-drying-authority.md)
- [stage-4-single-grade-gate.md](stage-4-single-grade-gate.md)
- [stage-5-settlement.md](stage-5-settlement.md)

## Method

- Evidence classes: `source-verified` for every claim; no `runtime-probed`, `committed-artifact` or `historical` claim was relied on.
- Trace: `TOOL_REGISTRY` entry → handler → engine mutation → Night caller → observation → ledger → NAV.
- No `bun test`, full check chain, live provider or fixed-seed dispatcher run was executed.
- `prior/` and `probes/` were not present in this folder and were not touched; no source, tests, catalogs, config or `lat.md/` were modified.
