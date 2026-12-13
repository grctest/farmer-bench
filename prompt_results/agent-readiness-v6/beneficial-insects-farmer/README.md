# Beneficial-insects farmer - readiness audit (v6 re-run)

Persona: a biological-control releaser buying living allies to suppress named pest guilds for a bounded window instead of spraying.
Prompt: `prompts/scenario-prompts/61-beneficial-insects-farmer.md`.
Fixed setup for any cited run: seed 1 (or the artifact's recorded seed), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime was **not re-probed** (no dispatcher probe was authorized); every claim is **source-verified**, **committed-artifact** or **historical**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. Field releases are registered once, priced per acre, capped by active records, given unique ids, and reach real pest-quality settlement through a crop-aware, pressure-aware suppression path. The main defects are a paid input lot consumed without a value write-down (double charge, inflated NAV), a beneficial catalogue that only covers two pest guilds on eight field crops, and a misleading suppression readout.
- Economic result: **not established**. No fixed-seed 365-day run was executed, and the efficacy/cost/persistence bands are provisional extension-service estimates, so neither technical support nor one seed proves persona profitability.

## Evidence discipline

Labels used throughout: **source-verified** (read in current `src/farmbench`), **committed-artifact** (a dated file in the repo), **runtime-probed** (none here), **historical** (a prior report's claim). Prior audits preserve finding ids but cannot establish current status; each item below was re-derived from source at its current symbol owner.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Profiles | [stage-2-profiles.md](stage-2-profiles.md) | Functional (provisional bands) |
| 3 Release | [stage-3-release.md](stage-3-release.md) | Partially functional |
| 4 Suppression | [stage-4-suppression.md](stage-4-suppression.md) | Functional (narrow guild coverage) |
| 5 Neutrality | [stage-5-neutrality.md](stage-5-neutrality.md) | Functional |
| 6 Spray interplay | [stage-6-spray-interplay.md](stage-6-spray-interplay.md) | Partially verified (source only) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 0, Medium 2, Low 6.
Method and evidence classes: [verification.md](verification.md).
