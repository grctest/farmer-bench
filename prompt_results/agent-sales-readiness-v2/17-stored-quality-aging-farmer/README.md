# Audit 17 — The stored-quality-aging farmer

Persona: fixed-seed (`--seed 1`) 365-day storage-aware grain agent. It watches stored quality degrade, chooses when to dry or sell, and verifies aging/reconditioning change realized price. Scope: storage-to-price transmission only.

**Verdict: nightly aging and drying recovery are LIVE and reach settlement through the persisted lot grade.** There is no single consolidated grade receipt, and the observation exposes current grade but not the stored-day count or a projected post-dry price.

Design baseline: `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/season-workflows.md`, `lat.md/enterprise-economics.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Nightly aging](stage-2-nightly-aging.md) · [Stage 3 — Grade after days](stage-3-grade-after-days.md) · [Stage 4 — Drying recovery](stage-4-drying-recovery.md)
- [Stage 5 — Tool exposure](stage-5-tool-exposure.md) · [Stage 6 — Settlement coupling](stage-6-settlement-coupling.md) · [Stage 7 — Timing payoff](stage-7-timing-payoff.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings
| ID | Severity | Summary |
|---|---|---|
| F17-01 | Medium | Grade aging is split across three nightly writers with no consolidated receipt. |
| F17-02 | Medium | Observation lacks stored-day count and projected post-dry settlement price. |
| F17-03 | Low | `grainGradeAfterStorageDays` is live at settlement via `market-system.ts:129`. |
| F17-04 | Low | Drying recovery reachable through `store_grain`/`manage_storage`, not a standalone tool. |

