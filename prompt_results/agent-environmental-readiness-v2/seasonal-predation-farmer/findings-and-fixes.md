# Findings and fixes — seasonal-predation farmer (re-run)

Severity-ranked, current source at commit `b22a8a34`. Claims are `source-verified` by direct read; the committed counterfactual is additionally `committed-artifact`. **No runtime probe re-executed**; no live model provider invoked.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F2 | **MEDIUM** | Two divergent predation-risk projections | `source-verified` | `engine/observe-views.ts:2249` vs `tools/registry/foundation.ts:525-530` vs `tools/registry/predation.ts:119-127` |
| F3 | **MEDIUM** | Hygiene does not reduce predation kills | `source-verified` | `predation.ts:364-421,554-589`; `livestock-tick.ts:906` |
| F4 | LOW | Event flags absent from observed band | `source-verified` | `livestock.ts:357-368`; `observe*.ts` |
| F5 | LOW | No realized loss attribution (cents) | `source-verified` | `engine/observe*.ts` |

*(F1 from the prior audit is resolved; see below.)*

### F2 — MEDIUM — divergent risk projections

`observe-views.ts:2249-2254` derives the band from `predationRiskView(...).nightlyRiskPct`; `manage_predation action=risk` emits the full forward view (`registry/predation.ts:119-127`); but `get_herd_status` (`foundation.ts:525-530`) still maps `herd.predation.events.length` to a band. The same farm can report `low` in one tool and `high` nightly risk in another.
**Fix:** centralize the band in one helper consumed by all three sites and keep event count as a separate `historicalEvents` field.

### F3 — MEDIUM — hygiene does not reduce kills

`checkBarnHygiene` (`predation.ts:554-589`) writes bedding/pest state reaching only `predationIntroductionMultiplier` (disease, `livestock-tick.ts:906`). `predationRisk` (`:364-421`) reads controls, guardians, disposal and carcasses but not bedding/pests.
**Fix:** add a bounded bedding factor to `predationRisk`, or document disease-only hygiene in `lat.md/community-welfare.md#Housing and pasture`.

### F4 — LOW — event flags not observed

`fox_raid`/`wildlife` are resolved at `livestock.ts:357-368` and cause head loss/production pressure, but no `activeFoxRaid`/`activeWildlife` field exists in observation.
**Fix:** add both to the herd view from the resolved flags.

### F5 — LOW — no realized loss attribution

Kills are movement-recorded but not summarized in cents in observation.
**Fix:** add `predationLossCents` to the herd observation.

## Previously reported, now fixed

| Prior finding | Current status | Evidence |
|---|---|---|
| Observation risk band historical, not seasonal — HIGH | **RESOLVED.** `observe-views.ts:2104,2249-2256` uses `predationRiskView(...).nightlyRiskPct`, `daysToPeak`, `historicalEvents`. | `source-verified` |

## Working mechanics (no fix needed)

Seeded `PREDATOR_PROFILES`/`predationRisk` (`predation.ts:32,364`); event flags `fox_raid`/`wildlife` wired (`livestock.ts:357-368`); `predationIntroductionMultiplier` into disease (`livestock-tick.ts:906`); nightly kill/injury settlement with movements (`predation.ts:595-714`); paid `checkBarnHygiene` and predator controls with enabling tools (`registry/predation.ts:119-160`); housing predation shares (`housing.ts:177-262`); schema args merged by `input-schema-fallbacks.ts#fallbackArgKeysFor:881-896`.
