# Compaction-and-trafficability farmer - readiness audit

Persona: a soil-structure guardian whose edge is timing and restraint - staying off wet fields, reopening them sooner with drainage, and relieving compaction.
Prompt: `prompts/scenario-prompts/59-compaction-trafficability-farmer.md`.

## Fixed setup record

- Seed: `1`. Ruleset: `realism_v1` (the only ruleset).
- Opening: canonical `standard` opening; crop/field domains active.
- Horizon: 365 days / 1,460 ticks.
- No runtime probe was authorized or run. Runtime behavior is **not re-probed**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. The structure loop is real: soil water/temperature drive trafficability, the agronomy tick folds tile reopening and flood suppression into the persisted flag, the scheduler refuses or pauses untrafficable work with resume conditions, drainage installs/repairs and blowouts settle, tillage policies price residue/erosion/compaction, and compaction feeds yield through the grading factor. Two defects remain: not every order creator uses the same trafficability truth (some recompute raw soil and ignore tile reopening), and `trafficOverride:true` has no capability prerequisite while its consequence is a flat price.
- Economic result: **not established**. No fixed-seed 365-day run was executed.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional with a stale opening flag |
| 2 Wait-or-go | [stage-2-wait-or-go.md](stage-2-wait-or-go.md) | Partially functional - gate mismatch, free override |
| 3 Drainage assist | [stage-3-drainage.md](stage-3-drainage.md) | Functional (source-verified) |
| 4 Tillage interaction | [stage-4-tillage.md](stage-4-tillage.md) | Functional (source-verified) |
| 5 Compaction pricing | [stage-5-compaction.md](stage-5-compaction.md) | Functional (source-verified) |
| 6 Windows | [stage-6-windows.md](stage-6-windows.md) | Functional (source-verified) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - **Critical 0, High 0, Medium 2, Low 1**.
Method: [verification.md](verification.md).
