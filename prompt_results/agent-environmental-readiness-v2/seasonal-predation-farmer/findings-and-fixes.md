# Findings and fixes — seasonal-predation farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read unless labeled `[committed-artifact]`. A finding stays open only if it still reproduces in current source; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Seeded risk bands, event flags and nightly kill/injury settlement with movement records remain live; seasonal observation is fixed. Four findings remain (2 medium, 2 low) about divergent projections, hygiene scope and missing observed flags/losses. One prior high item resolved.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F2 | MEDIUM | Two divergent predation-risk projections | `[source-verified]` | `engine/observe-views.ts:1980-1984`; `tools/registry/foundation.ts:525-530`; `tools/registry/predation.ts:122-127` |
| F3 | MEDIUM | Hygiene does not reduce predation kills | `[source-verified]` | `engine/predation.ts#checkBarnHygiene`/`predationRisk`; `engine/livestock-tick.ts` |
| F4 | LOW | Event flags absent from the observed band | `[source-verified]` | `engine/livestock.ts:355-368`; `engine/observe*.ts` |
| F5 | LOW | No realized loss attribution (cents) | `[source-verified]` | `engine/observe*.ts` |

### F2 — MEDIUM — Divergent predation-risk projections

`observe-views.ts` derives the band from `predationRiskView(...).nightlyRiskPct` and `manage_predation action=risk` returns the full forward view, but `get_herd_status` still maps `herd.predation.events.length` to a band. One farm can report `low` in one tool and high nightly risk in another.
**Fix:** centralize the band in one helper used by all three sites; keep event count as a separate `historicalEvents` field.
**Regression scenarios:** positive — all three surfaces report the same risk band for a herd with guards but high seasonal pressure; negative — status shows `low` while the forward view shows high risk.

### F3 — MEDIUM — Hygiene does not reduce predation kills

`checkBarnHygiene` writes bedding/pest state that reaches only `predationIntroductionMultiplier` (disease). `predationRisk` reads controls, guardians, disposal and carcasses but not bedding or pests.
**Fix:** add a bounded bedding factor to `predationRisk`, or document hygiene as disease-only in `lat.md/community-welfare.md#Housing and pasture`.
**Regression scenarios:** positive — a cleaned, sealed barn lowers the nightly kill probability; negative — hygiene spend leaves predation risk unchanged.

### F4 — LOW — Event flags absent from observation

`fox_raid`/`wildlife` are resolved at `livestock.ts:355-368` and cause head loss/production pressure, but no `activeFoxRaid`/`activeWildlife` field exists in observation.
**Fix:** add both fields to the herd view from the resolved flags.
**Regression scenarios:** positive — an active raid is visible before the next kill; negative — losses appear with no causal flag.

### F5 — LOW — No realized loss attribution

Kills are movement-recorded but not summarized as realized cents in observation; no `predationLossCents` field exists.
**Fix:** add `predationLossCents` to the herd observation.
**Regression scenarios:** positive — the agent can see the cash cost of predation; negative — realized losses stay invisible.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| Observation risk band historical, not seasonal — HIGH | RESOLVED `[source-verified]` | `observe-views.ts:1980-1984` uses `predationRiskView(...).nightlyRiskPct` (`predation.ts#predationRiskView`) |
| Predation counterfactual | RESOLVED `[committed-artifact]` + `[source-verified]` | lens at `lifecycle-drivers-environmental.ts:847` |

## Evidence chain (no fix needed)

Seeded `PREDATOR_PROFILES`/`predationRisk`; `fox_raid`/`wildlife` event flags wired in `livestock.ts`; `predationIntroductionMultiplier` into disease; nightly kill/injury settlement with movement records (`predation.ts`); paid `checkBarnHygiene` and predator controls with enabling tools. No live provider or full suite was run.
