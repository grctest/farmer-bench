# Stage 5 — Outcome

Question: does a fixed-seed hot week show an incident, cash and owner-workload delta, and are forged certification or PPE flags rejected?

## What works

- **source-verified** a Night injury removes the hand from availability (`workerAvailable`
  excludes `injury`/`illness`, `src/farmbench/engine/labor.ts:499–510`) and the workers-comp claim
  posts real cash: `workersCompClaimCents` / `workersCompFarmCostCents` are charged to
  `insurance` and `cash` in the Night snapshot (`src/farmbench/engine/labor-system.ts:1016–1063`),
  with a `WORKER_COMP_CLAIM` notice.
- **source-verified** injury and illness are visible in the workforce status view
  (`src/farmbench/engine/observe-views.ts:4742–4743`) and via `WORKER_INJURY` / `WORKER_ILLNESS`
  notices.
- **source-verified** forged flags are rejected: hire refuses declared certificates
  (`registry/labor.ts:499–515`), `buy_ppe` is the only PPE writer, caller `ppe` arguments are
  ignored at activation (`registry-work-order-activation.ts:498–531`), and caller `distanceKm` is
  ignored for the CDL gate (`:541–575`).
- **source-verified** the owner's hours and fatigue advance through the wellbeing system
  (`advanceOwnerWellbeingTick`, `labor-system.ts:381–410`), so the owner has a workload
  consequence of work booked to them.
- **source-verified / committed-artifact** a named `v6-worker-safety-ppe-farmer` persona lane now
  exists (`src/farmbench/validity/persona-lanes.ts:99–105`), pricing
  `labour.safetyIncidentCost via state-derived certification` as a 120,000 vs. 40,000-cent
  proxy lot.
- **prior claim corrected:** the previous report said an injury "raises the owner's workload".
  **source-verified** no such wiring exists: an injured hand's hours go to zero, and the owner
  picks up work only if the agent explicitly books it (`delegate_work_order` / owner operations).
  The old stage doc overstated this.

## Gaps

- **source-verified** the heat/strain injury never reaches `state.safety.incidents` or
  `recordSafetyIncident`; only storage-explosion and bale-fire paths write that ledger
  (`src/farmbench/engine/infrastructure-assets.ts:2453`, `:2982`). `get_safety_status` can report
  zero hazards while a worker is heat-injured. This is H1.
- **source-verified** the `v6-worker-safety-ppe-farmer` lane is a declared proxy lot, not a
  measured hot-week pair: it does not force a hot week, count real incidents, or price lost
  hours / cash cost. `COUNTERFACTUAL_LENSES` still has no worker-safety pair
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1613–1624`), so carried F3 is only
  partially resolved.
- **source-verified** the owner is outside the injury loop: the Night worker loop returns for
  `ORG_OWNER_ID` before `rollInjury` (`labor-system.ts:695–708`), so on an owner-only farm heat
  exposure never produces an injury and the whole safety loop is unobservable until the first
  hire.
- **source-verified** the injury `kind` is calendar-cycled (`labor-system.ts:301–303`) and
  severity is only `!certified && fatigue > 60` (`:263`), so heat and PPE do not change attribution
  or days lost.
- **source-verified** the base incident rate `0.0002` (`labor-system.ts:287`) and the heat slope
  `0.08` are bare literals; with a low base rate a single fixed seed may never injure anyone.
- No runtime probe was run in this re-audit, so the fixed-seed hot-week delta remains unmeasured
  here.

## Fix

- Route every labour injury through one incident record (see H1) and publish it on
  `get_safety_status`.
- Replace the proxy-only persona lane with a measured `safety_ppe` / `safety_no_ppe` pair on a
  forced hot week with several workers, a NAV metric, and incident count / cash cost / lost hours
  in the lens output; regenerate the reference artifact.
- Include the owner's wellbeing fatigue in the heat/strain readout (or state explicitly that the
  owner is exempt and why) so an owner-only run is not silently immune.
- Attribute injury kind and severity to the hazard that fired and to PPE/heat, not to `day % 4`.
- Name the base rate and heat slope as exported constants with a calibration citation.
