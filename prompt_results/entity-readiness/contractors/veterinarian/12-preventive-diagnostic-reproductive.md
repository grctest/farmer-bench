# Stage 12 – Preventive, diagnostic and reproductive economics

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

Preventive diagnostics are priced and effective (`vaccinate` 2,500¢, `preg_check` 1,800¢, `lameness_score` 900¢, `fec` 1,200¢, `scc` 800¢), sync protocols span 26,000–38,000¢ and embryo transfer is 250,000¢, and each is a real action with a persisted outcome rather than a catalog price with no caller. They must be distinct from the `call_vet` fee and the consultation fee.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 12.1 | The five diagnostic prices are as published | source-verified | `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS` l.24-57 | Pass |
| 12.2 | Diagnostics require a scheduled, due task, skill and (for vaccinate/preg_check) the vet-assistant certificate | source-verified | `runHealthDiagnostic` l.229-257 | Pass |
| 12.3 | Vaccination is effective only through the cold chain | source-verified | l.321-353 → `vaccineEfficacy` (`vaccine-efficacy.ts`); `vaccinateHerd` (`livestock-disease.ts` l.385-389) | Pass – persisted vaccination record |
| 12.4 | SCC diagnostic changes dairy state and posts treatment | source-verified | l.288-313 (SCC, mastitis, withdrawal treatment) | Pass |
| 12.5 | Diagnostics post to `veterinary` and record a bounded outcome | source-verified | l.362-378, l.273-279 | Pass |
| 12.6 | A direct `pregnancy_check` (1,500¢) can also be called | source-verified | `registry-livestock-husbandry.ts` l.680-768 | Pass |
| 12.7 | The two pregnancy-check paths are one authority | source-verified | direct path records `preg_check` via `recordHealthTaskOutcome` (l.720-726); programme path records the same kind via `runHealthDiagnostic` (l.239-279) at 1,800¢ | **Fail** – two prices and two gate stacks; the cheaper direct path skips due/skill/cert and returns exact `bred` truth while the programme path returns a noisy draw (VET-110) |
| 12.8 | Sync protocols are 26,000/32,000/38,000¢ | source-verified | `advanced-reproduction.ts#SYNC_PROTOCOLS` l.52-71 | Pass |
| 12.9 | Sync protocols are real persisted actions | source-verified | `scheduleSyncProtocol` l.157-220 (record + `veterinary` posting); `advanceReproductionNight` l.274+ resolves timed AI on the AI day | Pass |
| 12.10 | Embryo transfer is 250,000¢ with a persisted outcome | source-verified | `EMBRYO_TRANSFER_COST_CENTS` l.77; `EMBRYO_TRANSFER_SUCCESS` l.80; handler l.390-480 | Pass |
| 12.11 | These prices are distinct from the 8,000¢ `call_vet` fee and the 25,000¢ consult fee | source-verified | `call-vet.ts` l.21; `consultation.ts` l.39; the four tables are separate constants | Pass |
| 12.12 | Copper-risk advice is a real caller, not a catalog label | source-verified | `livestock-nutrition.ts#assessCopperRisk` l.675-699 consumed by `consultation.ts#applyNutritionistAdvice` l.928-954 and the read-only `assess_copper_risk` tool | Pass for the nutritionist/read tool; no vet path calls it |
| 12.13 | Preventive/reproductive actions are script-gated | source-verified | no `vetScriptFor` in `herd-health-programme.ts`, `advanced-reproduction.ts` | Not gated (observation) |

## Economics (source-derived, neutral standing)

- Preventive diagnostics: 2,500 + 1,800 + 900 + 1,200 + 800 = 7,200¢ for one round of all five on one herd; the programme requires a scheduled task before each, so the full set also costs five schedule slots out of `MAX_HEALTH_TASKS_PER_HERD` = 12.
- Sync + AI: 26,000–38,000¢ per protocol plus semen (`SEMEN_FEES_CENTS`, `livestock-ration.ts` l.518) before any conception. Efficacy is only 1.0–1.1 on a weather- and semen-derived conception probability, so the expected cost per conception is many multiples of the protocol fee.
- Embryo transfer: 250,000¢ at a published 0.5 success share – an expected 500,000¢ per established pregnancy, before the recipient's gestation costs. This is a high-capital option, not a routine vet call.
- The direct pregnancy check at 1,500¢ gives exact truth; the programme's 1,800¢ noisy version is dominated.

## Full trace

`schedule_health_programme` → `scheduleHealthProgramme` (`herd-health-programme.ts` l.119-156) → `run_herd_diagnostic` → `runHealthDiagnostic` (l.209-...) → task due check (l.242-257) → cash (l.258-260) → seeded draw on `health.treatment` (l.261-272) → herd/programme patch (l.273-355) → `veterinary`/`cash` posting (l.362-378) → notice and observation via `herdHealthAlerts`. `schedule_sync_protocol` → `scheduleSyncProtocol` (`advanced-reproduction.ts` l.157) → record in `herd.advancedReproduction` → Night `advanceReproductionNight` resolves timed AI. `transfer_embryo` → `transferEmbryo` (l.390) → 250,000¢ posting and seeded conception.

## Verdict

**Pass** on the existence and effect of the priced preventive, reproductive and diagnostic actions – each has a live caller and a persisted outcome. **Partial** on price coherence: the pregnancy check has two authorities (1,500¢ exact/direct vs 1,800¢ noisy/programme) and the vet's preventive surface is not script-gated at all.
