# Findings and fixes — 05-zone-rollup-farmer

Severity: Critical → High → Medium → Low. Every finding cites either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe run against the current source.

**Evidence labels:** source-verified = traced in current `src/`; runtime-probed = re-ran a `--seed 1` probe this audit; committed-artifact = pre-existing committed probe output retained as evidence.

**Seed-1 run used throughout:** `farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, finalHash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`, via the `noop_loop` driver. No live model provider was invoked.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Zone means average unworked cells ([0.3,1] → 0.65, not 0.30) |
| F2 | Medium | qDayByZone/nutrientQByZone not exposed by any tool |
| F3 | Low | cachedFieldRollup unwired; memo covers read path only |
| F4 | Low | No runtime-probed NAV delta from a zone-quality change |

---

## F1 — High: qDayRollup mean-dilutes partial coverage within each zone

**Source:** `spatial-nutrients-spray-health.ts#qDayRollup:1198-1222` takes the arithmetic mean of every cell in a zone and then weights zone means by acres; `grid-tick.ts#closeNightChunks:779-788` feeds all strip cells (`:706-719`). `workedFraction` (`coverage.ts:92`) is not passed into the rollup.

**Live caller chain / probe:** `closeNightChunks` ← `applyGridTickToState` ← agronomy tick (Night) → `gridQuality.fields[fieldId].qDay` → scoring. Runtime probe imports current `qDayRollup` directly.

**Evidence:** runtime-probed, source-verified

**Impact:** Within-zone partial coverage is diluted toward the unworked-cell mean, so a high-quality small worked area cannot dominate correctly; acreage weighting between zones is correct but does not fix within-zone dilution.

**Fix:** Add `workedCellsByZone` to `qDayRollup`, pass the rasterized work-order mask from `advanceWorkOrder` through `applyGridTickToState`, and assert the `[0.3,1] @10ac → 0.30` case.

---

## F2 — Medium: Zone quality is written but not observable

**Source:** `grid-tick.ts:871-891` writes `gridQuality.fields[fieldId].qDay`/`qDayByZone`; grep under `src/farmbench/tools/` finds no reader. `get_grid_status` (`tools/registry/grid.ts:69-74`) and zone detail readers omit quality fields; `buildObservation` has no zone-quality view.

**Live caller chain / probe:** `closeNightChunks` writes the values; no read tool projects them to the agent.

**Evidence:** source-verified

**Impact:** An agent managing uneven zones cannot verify that the correct acreage-weighted quality reached NAV.

**Fix:** Publish `qDay`, `qDayByZone`, `nutrientQByZone`, `lastNightClosed` in `liveGridSummary`, zone detail and `buildObservation`.

---

## F3 — Low: cachedFieldRollup has no production caller

**Source:** `parallel/rollup-cache.ts#cachedFieldRollup:163` has no caller in `src/farmbench`; `cachedZoneMean:133` is live only at `tools/registry/grid.ts:60`; `createRollupCache` is live at `grid-tick.ts:256`.

**Live caller chain / probe:** No caller chain for `cachedFieldRollup`; `markRollupDirty` is called by `grid-tick.ts:665` and `notifyZoneCommits` on zone commits.

**Evidence:** source-verified

**Impact:** A memoization helper is published but unused; no math change, just dead surface.

**Fix:** Use it in `closeNightChunks`/`cropAssetValues` if memoization is intended, otherwise delete it and update `lat.md/spatial-realism.md#Parallel determinism and caching`.

---

## F4 — Low: NAV delta not runtime-probed this audit

**Source:** A prior synthetic zone stand probe produced `growingCrops: null` for both quality 1 and 0.5 (committed artifact); this audit re-probed `qDayRollup` dilution and confirmed `zoneCropValues` is live in scoring, but did not produce a seeded tool-driven NAV delta.

**Live caller chain / probe:** `zoneCropValues` ← `cropAssetValues` (`scoring.ts:1103`) ← `computeNav`/`scoreFarmRun` (source-verified).

**Evidence:** committed-artifact, source-verified

**Impact:** The causal claim "change one zone quality → NAV moves correctly" remains source-verified, not runtime-probed.

**Fix:** Add the seeded zone-plant + Night-close + `scoreFarmRun` integration probe and report the growing-crop NAV delta explicitly.

---

## Now-fixed / resolved since the previous audit

- **Prior "zoneCropValues is test-only" claim is stale** — `scoring.ts#cropAssetValues:1103` calls `zoneCropValues` in production; `computeNav:757` and `scoreFarmRun:968` consume the result (source-verified). Keep a regression test guarding the scoring call. Evidence: source-verified.
- **Acreage weighting between zones verified** — `qDayRollup:1214-1220` weights zone means by `zoneAcres` and `rollupZoneScalars` (`field-zones.ts:249`) weights by acreage; the remaining defect is within-zone dilution (F1). Evidence: source-verified.

## Verified working (not findings)

- `qDayForCell` (`spatial-nutrients-spray-health.ts:1164`) is a bounded GDD-weighted geometric blend that throws unless sensitivities sum to 1 (source-verified).
- `rollupZoneScalars` (`field-zones.ts:249`) weights zone scalars by acreage and is live via `buildFieldZonesFromSamples:544` (source-verified).
- `zoneCropValues` (`realism/zone-nav.ts:20`) is consumed in production by `scoring.ts#cropAssetValues:1103` → `computeNav`/`scoreFarmRun` (source-verified).
- `createRollupCache` (`rollup-cache.ts:54`) is live at `grid-tick.ts:256`; `cachedZoneMean` is used by `get_grid_status` (`tools/registry/grid.ts:60`); memoization does not change weighting (source-verified).
- Field quality reaches scoring via `gridQualityFactorFor` and `qDayByZone` (source-verified).

## Scope guardrails observed

Farmer home life, post-death succession, unrelated tech trees, and marketing were not audited except where the named lens directly changes them. No source, test, config, lat.md, prompt, or reference artifact was modified.
