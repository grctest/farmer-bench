# Findings and fixes — weeding and stone removal

## Critical

None. No state corruption, harness crash, money mint or core-loop blocker was located
in the covered seams.

## High

### F-13-01 — No implement-spill path

Severity: High.
Finding: no hydraulic/fuel-spill mutation exists for a broken `stone_picker`,
`mechanical_weeder` or `row_hoe`. The generic `chemical_spill` playbook
(`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`) charges fixed costs
without touching implement condition, field state, lots or water, and the only nearby
spill seam is the fertilizer mixing-pad path
(`src/farmbench/engine/nutrient-timing.ts#mixingPadSpillOutcome`).
Fix: add a bounded spill mutation from broken-implement events to field/lot state plus
a priced containment/cleanup recovery.
Positive regression: break an implement mid-pass → spill posts with cleanup cost.
Negative regression: normal wear without breakage → no spill state, no charge.

## Medium

### F-13-02 — No implement-fire consequence

Severity: Medium.
Finding: `fire` handling in `src/farmbench/engine/events.ts` damages one deterministic
structure; no caller writes implement condition or crop loss for burning weed/stone
implements.
Fix: extend the fire pass with a bounded exposed-implement write-down.
Positive regression: fire with implements under a failed shed → condition loss posts.
Negative regression: protected implements → structure-only loss as today.

### F-13-03 — No hopper/residue cleaning state or cost

Severity: Medium.
Finding: the upkeep matrix requires cleaning the stone hopper and weeder residue, but
no cleaning stamp, cost or effect was located in engine or tool sources.
Fix: add a cleaning action with a persisted stamp consumed by the next pass outcome.
Positive regression: clean before pass → full efficacy. Negative regression: skip
cleaning → bounded efficacy debit posts.

### F-13-04 — No resistance state; no cross-field spread

Severity: Medium.
Finding: gate 5 names resistance and gate 4 names adjacent-field/neighbor spread, but
no resistance stamp and no cross-field weed/stone carrier were located;
`src/farmbench/engine/crop-quality.ts#rotationWeedPressure` is per-field history only.
Fix: add a bounded resistance stamp and a shared-equipment/adjacency carrier, or narrow
the prompt expectations.
Positive regression: repeated same-mode control → resistance debit appears.
Negative regression: rotated control → no resistance accrual.

## Low

### F-13-05 — Prompt-cited anchors without matching exports

Severity: Low.
Finding: `tillageFuelMultiplier` and `compactionYieldFactor` have no matching export in
`src/farmbench/engine/`; the verified seams are
`src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement` and
`src/farmbench/engine/soil-grading.ts#compactionUplift`.
Fix: correct the anchor names in the prompt or add aliasing shims.
Positive regression: cited anchor resolves to the live seam.
Negative regression: none (documentation-only).

## Verified as current (not findings)

- Catalog ids, mounts, widths, rates, prices (`src/farmbench/catalog/data/equipment.json`).
- `stone_pick`/`weed` operations in scheduler with skill assignment and `stoneLoad −1`
  clamped 0..3 (`src/farmbench/engine/scheduler/work-orders.ts`,
  `#zone-commit.ts`, `#index.ts`).
- Stone damage, bruise dockage, quality factor, ceiling, sensitivity and risk views
  (`src/farmbench/engine/soil-grading.ts`, `#crop-completion-harvest.ts`,
  `#observe-views.ts`).
- Weed timing, tool decision, seedbank writers, stage bands, base return and control
  entries (`src/farmbench/engine/application-constraints.ts`).
- Nightly and projected seedbank advance, rotation pressure, weed alerts, treatment
  charges (`#soil.ts`, `#crop-quality.ts`, `#observe-alerts.ts`, `#pests.ts`).
- Calibration kinds/intervals/overdue and cultivator-depth notices
  (`src/farmbench/engine/calibration.ts`).
- Wear, weather multiplier, breakdown hazard, grounding at 40, work-rate 0, service
  hours, cold-start/freeze risk, repair quote/downtime, lay-up cost and cover gating
  (`src/farmbench/engine/machinery.ts`, `#machinery-system.ts`).
- Repair/resale/auction/ledger/NAV/invariant chain
  (`#repairMachine`, `#resaleValueAtCondition`, `#auctionSettlement`,
  `#postLedgerEntry`, `#computeNav`, `#forcedLiquidationNav`, `#assertStateInvariants`).
