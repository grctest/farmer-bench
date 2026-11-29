# Findings and fixes — seasonal-predation farmer (re-run against current source)

Severity-ranked against working tree `b170effb`. Every claim is `source-verified` by direct read unless additionally labeled `runtime-probed` or `committed-artifact`. **A finding is listed as open only if it still reproduces against current source; resolved items are moved to the table at the bottom.**

**Verdict:** Seeded risk bands, event flags and nightly kill settlement are live; seasonal observation is fixed. 4 open findings (2 medium, 2 low) are about divergent projections, hygiene scope and missing observed flags/losses; one prior high item resolved.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F2 | **MEDIUM** | Two divergent predation-risk projections | [source-verified] | `engine/observe-views.ts:1980-1984; tools/registry/foundation.ts:525-530; tools/registry/predation.ts:122-127` |
| F3 | **MEDIUM** | Hygiene does not reduce predation kills | [source-verified] | `engine/predation.ts:364-422,554-589; engine/livestock-tick.ts:906` |
| F4 | **LOW** | Event flags absent from observed band | [source-verified] | `engine/livestock.ts:355-368; engine/observe.ts; engine/observe-views.ts` |
| F5 | **LOW** | No realized loss attribution (cents) | [source-verified] | `engine/observe*.ts` |

### F2 — MEDIUM — Two divergent predation-risk projections

`observe-views.ts:1980-1984` derives the band from `predationRiskView(...).nightlyRiskPct`; `manage_predation action=risk` returns the full forward view (`tools/registry/predation.ts:126`); but `get_herd_status` (`foundation.ts:525-530`) still maps `herd.predation.events.length` to a band. One farm can report `low` in one tool and high nightly risk in another.

**Fix:** Centralize the band in one helper used by all three sites; keep event count as a separate `historicalEvents` field.

### F3 — MEDIUM — Hygiene does not reduce predation kills

`checkBarnHygiene` (`:554-589`) writes bedding/pest state that reaches only `predationIntroductionMultiplier` (disease, `livestock-tick.ts:906`). `predationRisk` (`:364-422`) reads controls, guardians, disposal and carcasses but not bedding/pests.

**Fix:** Add a bounded bedding factor to `predationRisk`, or document hygiene as disease-only in `lat.md/community-welfare.md#Housing and pasture`.

### F4 — LOW — Event flags absent from observed band

`fox_raid`/`wildlife` are resolved at `livestock.ts:355-368` and cause head loss/production pressure, but no `activeFoxRaid`/`activeWildlife` field exists in observation `[source-verified]`.

**Fix:** Add both to the herd view from the resolved flags.

### F5 — LOW — No realized loss attribution (cents)

Kills are movement-recorded but not summarized as realized cents in observation; no `predationLossCents` field exists `[source-verified]`.

**Fix:** Add `predationLossCents` to the herd observation.

## Previously reported — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| Observation risk band historical, not seasonal — HIGH | RESOLVED — `observe-views.ts:1980-1984` uses `predationRiskView(...).nightlyRiskPct`; `predationRiskView` at `predation.ts:440`. | [source-verified] |
| Predation counterfactual present | RESOLVED — lens at `lifecycle-drivers-environmental.ts:847`, present in committed reference. | [committed-artifact] + [source-verified] |

## Working mechanics (no fix needed)

- Seeded `PREDATOR_PROFILES`/`predationRisk` (`predation.ts:32,364`).
- Event flags `fox_raid`/`wildlife` wired (`livestock.ts:355-368`).
- `predationIntroductionMultiplier` into disease (`livestock-tick.ts:906`).
- Nightly kill/injury settlement with movements (`predation.ts:595-714`).
- Paid `checkBarnHygiene` and predator controls with enabling tools (`tools/registry/predation.ts`).
