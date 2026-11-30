# Findings and fixes — smoke-and-bees farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** The profitable smoke lens, smoke→forage→taint chain and climate-enabled work windows are resolved. Three findings remain (2 medium, 1 low): `get_apiary_quality` omits `smokeTaintPct`, the food-safety read uses stale moisture/purity names, and `smoke_damaged` is grain-only in terminology.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F40-02 | MEDIUM | `get_apiary_quality` omits smoke taint | `[source-verified]` | `tools/registry/foundation.ts:609-663`; `engine/observe.ts:1005-1046` |
| F40-03 | MEDIUM | Stale moisture/purity in food-safety grade read (smoke read is correct) | `[source-verified]` | `engine/observe.ts:558-572`; `engine/bees.ts:197-198,214` |
| F40-04 | LOW | `smoke_damaged` grain-only; no honey equivalent (documentation) | `[source-verified]` | `engine/bin-entry.ts`; `engine/apiary-quality.ts` |

### F40-02 — MEDIUM — Taint missing from quality tool

`foundation.ts#apiaryQuality` lacks `smokeTaintPct` carried by `ApiaryObservation`; taint drives grade (`apiary-quality.ts`).
**Fix:** add `smokeTaintPct` to the quality row.
**Regression scenarios:** positive — the status tool shows current taint before the grade downgrades; negative — the agent cannot see taint without observation.

### F40-03 — MEDIUM — Stale grade fields

`observe.ts:558-572` reads `view.moisturePct`/`view.floralPurityPct`; persisted names are `honeyMoisturePct`/`honeyFloralPurityPct`. `view.smokeTaintPct` is a real `ApiaryState` field and is read correctly.
**Fix:** read the persisted `honey*` names directly.
**Regression scenarios:** positive — food-safety grade matches the settled lot; negative — the grade falls back to defaults.

### F40-04 — LOW — Terminology only

`recordBinEntry` writes `smoke_damaged` on grain lots; honey uses `smokeTaintPct → processing` grading, a separate live path.
**Fix:** document the distinction in lat.md; do not duplicate the grade authority.
**Regression scenarios:** positive — the docs distinguish the two paths; negative — a reader assumes one shared smoke-damage flag.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| No profitable smoke season | RESOLVED `[committed-artifact]` | `lotLens('smoke-and-bees-farmer','smoke-clear','smoke-tainted')` at `lifecycle-drivers-environmental.ts:866` |
| Smoke entirely inert / dead link | RESOLVED `[source-verified]` + `[runtime-probed]` | smoke reaches `forageIndex` (`bees.ts`), honey taint/health (`bees-winter-storage.ts`), wildfire raises the index (`events.ts`); `smokeForageFactor(80)≈0.308`, `honeyGrade(smoke30)=processing` |
| Work windows not enabled | RESOLVED `[source-verified]` | climate enables with run seed (`weather.ts`) |

## Evidence chain (no fix needed)

`SMOKE_RESTRICT_INDEX=55` work gating live; wildfire event catalog and seam raise live; `manageBeesCleanStorage` mitigates taint; alerts and observation surface smoke. No live provider or full suite was run.
