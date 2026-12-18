# Drift complaints, REI, labels, PPE and certification

Docs: `lat.md/community-welfare.md#Community standing`,
`lat.md/compliance-trade.md#Application label checks`,
`lat.md/environmental-systems.md#Worker safety`,
`lat.md/crop-operations.md#Interventions`,
`lat.md/tool-domains.md#Work-order tools`.
Source: `src/farmbench/engine/crop-interventions.ts`,
`community.ts`, `application-constraints.ts`, `safety.ts`, `safety-system.ts`,
`labour-compliance.ts`, `tools/work-order-label-checks.ts`,
`tools/registry-work-order-activation.ts`.

## Drift and complaints - source-verified

`applySprayDriftComplaints` (`crop-interventions.ts:344`) requires a seed and at
least one neighbour; otherwise it is a strict no-op. It derives pass geometry
from the wind-widened label setback (`sprayPassGeometry`), halves odds for a
same-day `spray_guard` (`sprayGuardCoverFactor`, `:369`), skips neighbours that
are not drift-exposed, computes a geometric exposure factor, and draws
`uniform(seed,'weather', appliedDay, 'drift:<order>:<neighbour>', 0)` (`:390`).
The complaint probability is `min(1, factor*1.5*cover*multiplier*(1+risk))`,
and a hit calls `recordDriftComplaint` with an explicit magnitude
(`sprayComplaintMagnitude`, `:414-423`). `COMMUNITY_COMPLAINT_KINDS`
(`community.ts:123`) includes `crop_damage` alongside drift/odour/runoff/noise/
trespass, and `recordNeighbourComplaint` (`:788`) docks standing (12 points by
default). Repeated uncleared drift persists as complaint chains priced by
`communityTermsMultiplier`.

## REI - runtime-probed + source-verified

`reiUntilTickFromHours(applicationTick, reiHours)` (`application-constraints.ts:1384`)
returns `applicationTick + ceil(reiHours/6)` (6 h per tick). Executed with a
12 h REI at application ticks 0/6/12/48: results 2/8/14/50 (two ticks of
protection each).
`reiEntryBlocked` (`:1372`) is `nowTick < reiUntilTick`, so field work is closed
until the tick. `reiEntryOutcome` (`crop-interventions.ts:457+`) blocks an REI
entry by default; a supervisor override needs a non-empty logged id (else
`RangeError`), and an entry that proceeds anyway records illness plus a
violation flag. `REI_OVERRIDE_MODES` admits only `blocked` or
`supervisor_override`.

## Labels - source-verified

`checkApplicationLabel` (`application-constraints.ts:519`) refuses on wind,
drift toward a sensitive area, inversion, rainfast, temperature and the other
closed reasons; `stageAllowed` (`:378`) and `bufferMet` (`:332`) back stage and
setback checks. `src/farmbench/tools/work-order-label-checks.ts` separates
`BLOCKING_LABEL_REASONS` (hard refusals such as PHI/REI/PLANT_BACK/BUFFER/
CROP_UNLABELED) from priced violations under the default policy, with a strict
mode that blocks the rest. A caller growth stage that disagrees with the stand
is refused (`registry-work-orders.ts:2003-2019`).

## Safety, PPE, certification, heat - runtime-probed + source-verified

- `certifiedRateMultiplier(certified)` (`safety.ts:7`) = 0.5 when certified,
  else 1 (probed); `applyCertifiedDiscount` is consumed by
  `safety-system.ts:14`.
- `heatInjuryFactor(tMaxC)` (`safety-system.ts:73`) = `1 + max(0,tMax-32)*0.08`
  (probed: 25C -> 1, 32C -> 1, 40C -> 1.64).
- `ppeHazardFactor` (`labour-compliance.ts:185`) allocates stocked PPE across
  employed heads: `1 - coverage*(1-bestFactor)`, so one respirator cannot
  protect a whole crew. `sprayPPEStocked` (`:214`) is a hard gate for spray
  activation (`work-order-activation.ts:516`) and contractor spray
  (`hire-contractor.ts:1120`); `buyPPE` (`:487`) stocks the equipment.
- Injured or ill hands are excluded by `workerAvailable` and injury durations
  are invariant-bounded.

## Verdict

**Guarded**: drift, REI, labels, PPE and certification are state-derived and
carry persisted consequences; missing PPE blocks spray rather than merely
raising risk.
