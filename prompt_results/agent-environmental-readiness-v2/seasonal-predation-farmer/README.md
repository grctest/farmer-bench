# Seasonal predation and disease - agentic readiness audit

Lens: can an AI agent run a 365-day season through the public tool surface
while predator activity peaks on seeded seasonal bands and introductions drive
disease - reading the calendar, guarding against fox raids and wildlife, keeping
barn hygiene and night shelter - and does the year reward that guarding?

Fresh source-only audit. No runtime probe, dispatcher probe or live model
provider was run (RULES.md), so runtime behavior is **not re-probed**. The
earlier run in this folder was re-read and replaced; every carried finding was
re-checked against the current tree.

## Documents

| Doc | Stage | Main sources |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Calendar/season, predator band, exposure, housing/hygiene status | `observe-views.ts#projectHerdBlocks`, `foundation.ts#herdStatus` |
| [02-seasonal-risk.md](02-seasonal-risk.md) | `predationRisk`, `PREDATOR_PROFILES`, seeded seasonal bands | `predation.ts:39-118, 366-457` |
| [03-introductions.md](03-introductions.md) | `predationIntroductionMultiplier`, disease, fox_raid/wildlife flags | `predation.ts:1056+`, `livestock-tick.ts:1110-1140`, `livestock.ts:377-390` |
| [04-housing-hygiene.md](04-housing-hygiene.md) | `checkBarnHygiene`, night shelter, guarding mutations | `predation.ts:789-824`, `livestock-husbandry.ts` |
| [05-nightly-losses.md](05-nightly-losses.md) | Predation plus disease mortality by calendar day | `predation.ts#advancePredationNight`, `livestock-tick.ts` |
| [06-observation.md](06-observation.md) | Do bands, introductions and hygiene alerts precede losses? | `observe-views.ts`, `observe-alerts.ts` |
| [07-profit.md](07-profit.md) | Is the loop rewarded or cosmetic over a year? | `runner/lifecycle-drivers-environmental.ts` |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes | all of the above |
| [verification.md](verification.md) | Method, evidence classes, limits | - |

## Verdict

**Partially ready.** Seasonal predator bands are real (per-predator peak day and
spread), the Night draw uses them, fox raid and wildlife event flags are wired,
hygiene rounds mutate the predation seam, and kills append movement records.
But a predation kill removes head without book value or a write-off, the risk
readout is phase-dependent and disagrees with `get_herd_status`, hygiene credit
for disease introduction is clamped at 1, and the retained-event cap silently
disables Night predation forever once reached.

Counts: **1 High, 4 Medium, 3 Low** - see [findings-and-fixes.md](findings-and-fixes.md).
