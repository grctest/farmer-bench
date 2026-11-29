# The graze-rest parasite-load farmer — audit index

**Verdict: Partially functional.** Paddock parasite load is accumulated by graze days, decayed by rest days, validated, persisted and exposed in readouts; drench/FEC/withdrawal is a live herd programme. The central suspected seam **reproduces**: the persisted paddock `parasiteLoad` has **no live consumer** in the herd tick, health, intake or NAV. Heavy grazing therefore carries no herd-health cost and a profitable rest-plus-drench counterfactual cannot be expressed.

**Technical support:** partial (stages 1–3 work; stage 4 broken). **Economic viability:** not established — no dispatcher probe was authorized, and the missing health path means no priced cost can be demonstrated from source.

Evidence labels: **source-verified** for every finding (direct reads of current `src/`, `lat.md/` and catalogs). Runtime dispatcher behavior **not re-probed**. No `runtime-probed` claims; no committed artifact is used as current proof.

## Stage map (prompt §3)

| # | Stage | Doc | State |
|---|---|---|---|
| 1 | Orientation — parasite load, graze/rest days exposed | `stage-1-orientation.md` | works |
| 2 | Accumulation — gain from real graze days | `stage-2-accumulation.md` | works |
| 3 | Decay — rest decay and floor | `stage-3-decay.md` | works (floor nuance) |
| 4 | Health reach — load → intake/condition/health | `stage-4-health-reach.md` | **broken** |
| 5 | Profit — heavy graze vs rest+drench, withdrawal at sale | `stage-5-profit.md` | not established |

Findings and exact fixes: `findings-and-fixes.md`. Now-fixed items: none — the suspected dead/advisory seam reproduces on current source (drench/FEC programme and paddock readouts are live, but they are not driven by paddock load).
