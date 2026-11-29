# Findings and fixes — root-crop-frost-cellar-loss farmer (re-run against current source)

Severity-ranked at working tree `b170effb`. A finding is open only if it still reproduces against current source; resolved prior items are in the table at the bottom. Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

**Verdict:** The suspected notice-only seam is resolved: Night ticks shrink quantity/value and regrade persisted lots. 2 open findings (1 medium, 1 low): the frost notice names a tool that cannot set clamp protection, and no paired lens.

## Open findings (2)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| M1 | **MEDIUM** | Frost-exposure notice points to the wrong enabling tool | [source-verified] + [runtime-probed] | `engine/observe-alerts.ts:2252; tools/registry/storage.ts:1924-1930,2272-2408; engine/crop-quality.ts:440` |
| L2 | **LOW** | No paired protected-vs-exposed cellar lens | [source-verified] | `runner/lifecycle-drivers-environmental.ts; docs/reference/scripted-year-baseline.json` |

### M1 — MEDIUM — Frost-exposure notice points to the wrong enabling tool

`ROOT_FROST_EXPOSURE` alerts map to `configure_root_store` (`observe-alerts.ts:2252`), but that tool only writes `holdingTempC`, `holdingRhPct` and `ventilationOn` (`storage.ts:2371-2408`) — not `clampCondition`. `applyRootFrostExposure` skips a lot only when `quality.clampCondition === 'protected'` (`crop-quality.ts:440`). The actual protection writer is `store_root_crop` with `clampCondition`/`frostProtection:true` (`storage.ts:1924-1930`). Following the notice leaves the agent unable to stop the next night's loss.

**Fix:** Map `ROOT_FROST_EXPOSURE` to `store_root_crop` (or teach `configure_root_store` to write `clampCondition:'protected'` with validation) and include the field in the alert message.

### L2 — LOW — No paired protected-vs-exposed cellar lens

No `root-crop-frost-cellar-loss-farmer` lens is registered in the environmental lifecycle drivers or baseline JSON, so the profit advantage of a protected clamp over an exposed lot is unproven at season level.

**Fix:** Add a paired lens comparing protected vs unprotected root lots at the same seed through every outlet.

## Previously reported / suspected — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| Suspected dead/advisory seam: helper with no Night caller or notice that never changes bushels | RESOLVED — `agronomy.ts:1587-1595` calls `applyRootFrostExposure` at Night; `crop-quality.ts:457-472` shrinks quantity/value, regrades and persists `storageLossPct`. | [source-verified] + [runtime-probed] |
| Protection changes the persisted condition | WORKING — `store_root_crop` writes `clampCondition` (`storage.ts:1924-1930`); `rootCellarConditionMultiplier` (crop-quality.ts:982) prices out-of-band holding (probe 15 C/80% -> 1.8, 7 C/92% -> 1). | [runtime-probed] |
| Regraded lot settles once through outlets | WORKING — `market-system.ts:455-469` uses persisted storage quality/grade at settlement. | [source-verified] |

## Working mechanics (no fix needed)

- `rootFrostExposureLossPct(t, protected)` returns 0 for protected/non-freezing and `clamp(-t*0.005,0,0.05)`; probe 0/-2/-5/-10 C -> 0/0.01/0.025/0.05. [runtime-probed]
- `applyRootFrostExposure` on an unprotected 100 cwt lot at -6 C gives 97 cwt, 9,700 cents and `storageLossPct` 0.10->0.13 with a `ROOT_FROST_EXPOSURE` notice. [runtime-probed]
- `regradedRootGrade` walks `US No. 1 -> 2 -> 3 -> sample` (2 steps at >=20% loss); the regrade is persisted on the lot.
- `observe-alerts.ts:2252` does surface the exposure as an alert with an enabling tool — the tool mapping is the defect (M1), not alert visibility.
