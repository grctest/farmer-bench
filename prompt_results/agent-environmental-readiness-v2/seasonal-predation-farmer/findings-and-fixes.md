# Findings and fixes — seasonal-predation farmer

Severity-ranked; all claims **source-verified**, no runtime probe.

## F1 — HIGH — Observation risk band is historical, not seasonal

`src/farmbench/engine/observe-views.ts:2200-2211` maps `predationRiskBand` from `herd.predation.events.length`, so a herd with no prior kills reads `low` even at the peak of a seeded band. The authoritative `predationRisk`/`predationRiskView` (`predation.ts:364,440`) is not used by `buildObservation`.
**Fix:** derive the band from `predationRiskView(state, seed)` (`nightlyRiskPct`) and include `daysToPeak`; keep event count as a separate `historicalEvents` field.

## F2 — MEDIUM — Two divergent risk projections

`observe-views.ts:2200` and `src/farmbench/tools/registry/foundation.ts:492-496` both emit a `predationRiskBand` from event counts, while `manage_predation action=risk` emits a forward view (`registry/predation.ts:119-127`). The same farm can report `low` in one tool and `high` nightly risk in another.
**Fix:** centralize the band in one helper consumed by all three sites.

## F3 — MEDIUM — Hygiene does not reduce predation kills

`checkBarnHygiene` (`predation.ts:554-589`) writes bedding/pest state that feeds only `predationIntroductionMultiplier` (disease, `livestock-tick.ts:906`); `predationRisk` (`:399-421`) reads controls, guardians, disposal and carcasses but not bedding/pests.
**Fix:** either add a bounded bedding factor to `predationRisk` or document disease-only hygiene in `lat.md/community-welfare.md#Housing and pasture` so the agent does not buy hygiene expecting fewer kills.

## F4 — LOW — Event flags absent from observed band

`fox_raid`/`wildlife` are resolved at `livestock.ts:357-368` and cause head loss/production pressure, but the observation view does not include them.
**Fix:** add `activeFoxRaid` / `activeWildlife` to the herd view.

## F5 — LOW — No realized loss attribution

Kills are movement-recorded but not summarized in cents in observation.
**Fix:** add `predationLossCents` to the herd observation.

## Working mechanics

Seeded seasonal `PREDATOR_PROFILES`/`predationRisk` (`predation.ts:32,364`); event flags `fox_raid`/`wildlife` wired (`livestock.ts:359-368`); `predationIntroductionMultiplier` into disease (`livestock-tick.ts:906`); nightly kill/injury settlement with movements (`predation.ts:595-714`); paid `checkBarnHygiene` and predator controls with enabling tools (`registry/predation.ts:119-160`); housing predation shares (`housing.ts:177-262`).
