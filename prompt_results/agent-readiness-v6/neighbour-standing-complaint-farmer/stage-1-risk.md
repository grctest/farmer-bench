# Stage 1 — Risk (`driftComplaintRisk`)

**Verdict: implemented and live; read tool is caller-contaminable (NSC-04).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | `get_drift_risk` tool, phase `*`; `spray_field` booking gate | `tools/registry/community.ts:1820-1873`, `tools/registry/field-work.ts:360-394` |
| Exposed (plumbing) | `TOOL_REGISTRY` → `providerVisibleTools` (non-placeholder) → `exportToolSchemas`; `availableToolsForState` phase filter | `tools/registry.ts:584,745,771,837` |
| Reachable | Neighbour geometry from persisted `NeighbourState` (distanceKm, bearing, kind, sensitiveCrop) | `engine/community.ts:654-690` |
| Executed | Booking: `dailyWeather(seed, day)` wind; completion: `fieldWeather(dailyWeather)` geometry per neighbour | `field-work.ts:369-380`, `engine/crop-interventions.ts:244-265,322-416` |
| Effective | Booking refuses when aggregate risk > tolerance 0.25 (`PRECONDITION_FAILED`, `DRIFT_RISK_EXCEEDED`, enabling `get_drift_risk`) | `field-work.ts:381-394`, `engine/community.ts:775-793` |
| Observable | `get_drift_risk` returns `driftComplaintRisk`, `sprayDriftDecision`, `waterSetback`, neighbours — but caller wind overrides (NSC-04) | `community.ts:1830-1870` (registry) |
| Settled/durable | Risk is computed, not persisted; consequences persist via complaint (stage 2) | `engine/community.ts:734-772` |

## Complete trace

`TOOL_REGISTRY` (`tools/registry.ts:584`) → dispatcher
`normalizeToolArgKeys`/`validateToolArgs` (`runner/dispatcher.ts:1362-1373`) →
`spray_field` handler (`field-work.ts:360`) → `driftComplaintRisk(state,{windMs,
windDirectionDeg},cropId)` (`engine/community.ts:734`) →
`sprayDriftDecision` delegating to `application-constraints.ts:43` at tolerance
`SPRAY_DRIFT_RISK_TOLERANCE=0.25` (`community.ts:775`) → refusal envelope at
booking. Completion path: scheduler work-order completion →
`applySprayDriftComplaints` (`crop-interventions.ts:322`) →
`sprayPassGeometry` (`:244`, `fieldWeather(dailyWeather(seed,day))` preserves
wind, `weather.ts:843-899`) → per-neighbour exposure
`sprayDriftExposureFromGeometry` (`:267`) → seeded roll
`uniform(seed,'weather',…,'drift:<order>:<neighbour>')` (`:368-374`) →
probability `min(1, factor*1.5*driftCover*driftMultiplier*(1+risk))` (`:383-386`).

Risk formula (source-verified): per exposed neighbour
`0.6 * sensitivity * 1/(1+distanceKm²) * (0.4+0.6*windFactor) * alignment`,
windFactor capped 1.5 at `windMs/5`, alignment = cos(delta to downwind bearing),
sum capped 0.9 (`community.ts:744-772`). Exposure (`neighbourIsDriftExposed`,
`:671-690`): within `DRIFT_KIND_MAX_DISTANCE_KM` (farm/beekeeper/water 1.5km,
town 3km, food_bank/coop 5km `:643-662`); food_bank/coop never exposed;
same-crop farm neighbours exposed when crop matches or is unspecified.
`waterSetbackGate` (`:695-731`, 30m) is read-only disclosure in
`get_drift_risk`; the hard buffer gate is the label path (84), out of scope here.

## Findings attached

- NSC-04 (Medium): `get_drift_risk` reads caller `windMs`/`windDirectionDeg`
  (`registry/community.ts:1836-1846`) despite description "caller wind values
  are advisory only" (`:1829`). Booking/completion use seeded weather, so the
  read can report risk 0 on a day `spray_field` then refuses — misleading, not
  a settlement bypass.
- Booking uses aggregate risk over **all** neighbours at creation day;
  completion re-derives per-neighbour geometry at the applied/completed tick —
  a queued order can therefore still draw a completion complaint. Bounded and
  disclosed by the complaint notice; noted, not ranked.
