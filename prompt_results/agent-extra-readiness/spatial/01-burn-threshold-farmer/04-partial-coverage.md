# Stage 4 — Partial coverage

**Question:** is `workedFraction` used so an unworked cell contributes zero burn rather than lowering
the mean burn of worked cells? Does a 2× rate over half a field get capped on the covered half?

**Verdict:** no-dilution is real, but it is achieved by **zone isolation**, not by the documented
`coverageCappedRate` path — that rate cap is inert in tool-driven work orders because the fraction
resolves to 1 at the zone-complete commit.

## What works

- `src/farmbench/engine/spatial/coverage.ts#workedFraction` (lines 156-163) counts `mask[cell] === 1`
  over all cells; `#coverageMetadata` (lines 178-186) wraps it. `work-orders.ts:1272` uses it to
  cross-check `impliedAcres` against `order.acres`.
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#coverageCappedRate` (lines 488-504) returns
  `rate * min(1, workedFraction)` and is called by `applyFertilizerToZones` (line 540),
  `applySprayToZones` (line 820) and `applyManureToZones` (line 1031).
- **No mean dilution:** `applyFertilizerToZones`/`applySprayToZones` mutate only `targetZoneIds`
  (lines 556-566 / 835-885). In the live commit `targetZoneIds: [zoneId]`; the clean half keeps its
  soil. Unworked grid cells initialize `qDay = 1` (`spatial/layers.ts#allocFieldGrid`, line 189), so
  `qDayRollup` over all zone cells is not dragged down by zeros.
- The half-field test (`zone-commit-grid-delta.test.ts:187`) confirms the untouched zone's N and
  qDay stay unchanged while the worked strip burns.

## What is broken or missing

- **`workedFraction` at commit is 1, always.** `crop-zone-commit.ts#zoneWorkedFraction` (lines
  167-174) returns `order.zoneProgress[zoneId] / 100`. The D/E commit fires only from
  `newlyCompletedZones` (`scheduler/index.ts:1140`; `work-orders.ts#newlyCompletedZones`, line 1363),
  i.e. when progress has reached 100. `coverageCappedRate` therefore receives `1` for every live
  application and never caps a partial pass. The coverage mask's real `workedFraction` is used only
  for invariant cross-checks. **Finding M2.**
- Consequence: a half-field, high-rate pass cannot be exercised through the public tool surface as
  a *partial within a zone* application; it exists only as "one zone fully worked, the other
  untouched" (which still avoids dilution) and in the direct-commit test. The dashboard parity view
  (`_elysia/.../observation.ts#applicationReceipts`, lines 4858-4880) computes
  `wholeFieldRate = requestedRate * workedFraction` and `parity`, but since `workedFraction` is 1 it
  always reports `match` — the parity display is effectively cosmetic in production.

## Fix

- Feed the coverage mask's real worked share into zone applications: in `#applyZoneDECommit`, derive
  `workedFraction` from `coverageMetadata(order.coverage.mask).workedFraction` (or expose
  `zoneWorkedFraction` from the mask) rather than `zoneProgress/100`, so a genuinely partial pass
  caps the rate. If zone-complete commit is the only supported path, remove the `coverageCappedRate`
  claim from the agent-facing docs and add an explicit partial-application tool path if the
  guarantee is meant to be live.
