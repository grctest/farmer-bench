# Findings and fixes — smoke-and-bees farmer (current-source re-run)

Severity-ranked against HEAD `b170effb`. Evidence: `source-verified`, `runtime-probed` (Node v26 TS-stripping), `committed-artifact`. No live model provider invoked.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F40-02 | MEDIUM | `get_apiary_quality` omits smoke taint | `source-verified` | `tools/registry/foundation.ts:609-663`; `engine/observe.ts:1005-1046` |
| F40-03 | MEDIUM | Stale moisture/purity in food-safety grade read (smoke read is correct) | `source-verified` | `engine/observe.ts:558-572`; `engine/bees.ts:197-198,214` |
| F40-04 | LOW | `smoke_damaged` grain-only; no honey equivalent (documentation) | `source-verified` | `engine/bin-entry.ts:270-390`; `engine/apiary-quality.ts:141-158` |

### F40-02 — MEDIUM — taint missing from quality tool

`foundation.ts#apiaryQuality` lacks `smokeTaintPct` carried by `ApiaryObservation`; taint drives grade (`apiary-quality.ts:141-158`). **Fix:** add `smokeTaintPct` to the quality row.

### F40-03 — MEDIUM — stale grade fields

`observe.ts:558-572` casts `view.moisturePct`/`view.floralPurityPct`; persisted names are `honeyMoisturePct`/`honeyFloralPurityPct`. Refinement: `view.smokeTaintPct` is a real `ApiaryState` field (`bees.ts:214`) and is read correctly. **Fix:** read the persisted `honey*` names directly.

### F40-04 — LOW — terminology only

`recordBinEntry` writes `smoke_damaged` on grain lots; honey uses `smokeTaintPct → processing` grading, a separate live path. **Fix:** document the distinction in lat.md; do not duplicate the grade authority.

## Previously reported, now fixed (no longer reproducing)

- **No profitable smoke season** — `lotLens('smoke-and-bees-farmer','smoke-clear','smoke-tainted')` at `lifecycle-drivers-environmental.ts:866`. `committed-artifact`.
- **Smoke entirely inert / dead link** — smoke reaches `forageIndex` (`bees.ts:924-928,1095-1103,1522-1530`), honey taint/health (`bees-winter-storage.ts:90-106`), and wildfire raises the index (`events.ts:672-687`). Probe: `smokeForageFactor(80)≈0.308`, `smokeHoneyTaintRisk(80,3)=6.7`, `honeyGrade(smoke30)=processing`. `source-verified` + `runtime-probed`.
- **Work windows not enabled** — climate enables with run seed (`weather.ts:1098-1106`). `source-verified`.

## Working mechanics

`SMOKE_RESTRICT_INDEX=55` work gating live (`work-windows.ts:14,124-227`); wildfire event catalog + seam raise live (`events.json:319-327`; `events.ts:472,672-687`); `manageBeesCleanStorage` mitigates 25% taint (`bees.ts:93`); alerts and observation surface smoke (`bees.ts:781-789`; `observe-views.ts:1243-1260,2032-2034`).
