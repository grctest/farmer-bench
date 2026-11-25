# Findings and fixes — beekeeper-coordination-bloom-spray farmer

Severity order: Critical → High → Medium-High → Medium → Low. Re-derived from current source.

## F36-01 — High — Settlement assumes an uncoordinated bloom spray unconditionally

**Evidence:** `src/farmbench/engine/bees.ts:1320-1324` passes `{hivesAdjacent: true, bloomSpray: true, coordinated}` for every delivered contract; `apiary-quality.ts:864-869` applies `feeDockShare 0.25` when `coordinated` is false; no spray order is checked at settlement.
**Why it blocks:** Any uncoordinated contract loses 25% of its fee even when no spray happened, making "coordination" a mandatory tax rather than a hedge against an actual hazard.
**Fix:** Derive `hivesAdjacent` from the hive seam and `bloomSpray` from a completed/active spray order on the target field within the contract window; apply the dock only when both are true.

## F36-02 — High — No fixed-seed profitable coordination season

**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents:-470673`, no apiary scenario; `runner/lifecycle-drivers-environmental.ts:11,66-80` only varies `honey_grade`.
**Why it blocks:** Prompt §3.7 has no season-level proof that coordination pays.
**Fix:** After F36-01, publish paired coordinated/uncoordinated scenarios with fee, standing and NAV breakdowns.

## F36-03 — Medium-High — Poisoning requires the literal `spray_adjacent` label

**Evidence:** `src/farmbench/engine/bees.ts:877-895` checks only `placement === 'spray_adjacent' || siting?.code === 'SITING_SPRAYER_ROUTE'`; `apiary-quality.ts:651-660` defines that siting; `assessHiveSiting` is only called when a seam has `siteKind` (`bees.ts:836-843`).
**Why it blocks:** A `near_bloom` hive on the sprayed field is not poisoned, so adjacency is not genuinely modeled.
**Fix:** Derive adjacency from field distance/geometry to the hive seam, independent of the placement label.

## F36-04 — Medium — Bee-hazard yield factor receives a boolean, not live colonies

**Evidence:** `crop-completion.ts:1056-1070` derives `coloniesForaging` boolean and passes it to `crop-quality.ts#beeHazardYieldFactor:786-792` (flat 0.88).
**Why it blocks:** One colony and a full apiary have identical yield damage, undermining "real colonies" and calibration.
**Fix:** Pass `effectiveHives(...)` or a health-weighted count and make the factor gradated.

## F36-05 — Medium — Standing hit conditional on a beekeeper neighbour

**Evidence:** `src/farmbench/engine/bees.ts:1408-1426` only calls `recordNeighbourComplaint` when `state.neighbours` contains `kind:'beekeeper'`; otherwise only a `BEEKEEPER_FALLOUT` notice is emitted.
**Why it blocks:** Without that neighbour seam, careless spraying has no standing consequence.
**Fix:** Fall back to the nearest sensitive neighbour or a generic community-standing adjustment.

## F36-06 — Medium — `get_bee_treatment_guard` not registered

**Evidence:** `engine/lifecycle-chains.ts:209` names it; no registry entry (compare `get_apiary_quality` at `tools/registry/foundation.ts:122`).
**Why it blocks:** The named orientation tool is undiscoverable.
**Fix:** Register an alias returning apiary withdrawal/guard data.

## Resolved since the prior audit

- Coordination no longer notice-only: `sprayer-hygiene.ts#notifyPollinators:383-413`, `#pollinatorNoticeActive:453-469`, consumed by `bees.ts:848,1317-1324` and `crop-operations.ts:620`.
- Bee-hazard yield debit lands: `crop-completion.ts:1054-1070` with live apiary state (not a placeholder).
- Poisoning and standing: `bees.ts:877-907,1408-1426`; `apiary-quality.ts#beekeeperFallout:859-875`; `community.ts#recordNeighbourComplaint`.
- Standing priced into NAV: `scoring.ts:330-341`.
- Pollinator/drift label checks live and state-derived: `application-constraints.ts:267-288,340-442`; `work-order-label-checks.ts:147-167`.

## Recommended fix order

1. F36-01 (remove unconditional settlement fallout) — otherwise all economics are distorted.
2. F36-03 (real adjacency) and F36-04 (gradated hazard factor).
3. F36-05 (standing fallback) and F36-06 (tool alias).
4. F36-02 (published profitability counterfactual).
