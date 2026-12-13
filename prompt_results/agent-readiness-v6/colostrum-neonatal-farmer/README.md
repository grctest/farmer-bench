# Colostrum and neonatal farmer - readiness audit (v6 re-run)

Persona: a newborn specialist whose edge is the first hours - colostrum inside the window, balanced minerals, copper safety, dystocia watched into calving.
Prompt: `prompts/scenario-prompts/67-colostrum-neonatal-farmer.md`.
Fixed setup for any cited run: seed 1 (or the artifact's recorded seed), current ruleset, opening scenario "standard diversified farm", herd detail `standard` unless a claim names `realism_v1` cohort/individual detail, horizon 365 days. Runtime was **not re-probed**; every claim is **source-verified**, **committed-artifact** or **historical**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. Colostrum status and the two-day window, mineral supplementation with inventory consumption, copper-toxicity outcomes with a 28-day withdrawal, assisted birth with a real fee and skill, and the Night survival accounting are all wired. The remaining defect is that colostrum feeding has no cash or inventory trace - the reserve is minted at birth and consumed for free.
- Economic result: **not established**. No fixed-seed 365-day run was executed; surviving head, treatment cost, withdrawals and NAV across timely/missed/poisoned/unassisted births are unmeasured.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Colostrum | [stage-2-colostrum.md](stage-2-colostrum.md) | Functional (no cash trace) |
| 3 Minerals | [stage-3-minerals.md](stage-3-minerals.md) | Functional |
| 4 Copper safety | [stage-4-copper-safety.md](stage-4-copper-safety.md) | Functional |
| 5 Dystocia | [stage-5-dystocia.md](stage-5-dystocia.md) | Functional |
| 6 Survival accounting | [stage-6-survival-accounting.md](stage-6-survival-accounting.md) | Functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 0, Medium 1, Low 1.
Method: [verification.md](verification.md).
