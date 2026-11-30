# Findings and fixes — consequence state contract

## Critical

None verified at source-only depth. No state-corruption, harness-crash, or money-mint path is claimed.

## High

### F-01 — Advisory projections readable as production truth
- Severity: High
- Finding: `herdDecisionProjection` and zone/commit advisory views resolve persisted ids but have no production mutation; an agent may act as if a projection already changed health, inventory, or grade. See `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`.
- Fix: Label projection-only fields in observation payloads and keep them out of settlement inputs; document in `lat.md/state-model.md`.
- Positive regression: timely chore keeps production fields green while projection shows risk; no premature sale block.
- Negative regression: skip all chores; projection warns but production degrades only via `advanceHerdForTick` — assert the two never alias.

### F-02 — Caller-supplied grade/health labels not uniformly ignored
- Severity: High
- Finding: `effectiveGradeForLot` and `livestockSaleGate` derive from persisted fields on the paths checked, but schema-level caller grade/moisture attestation parity was not exhaustively verified source-only.
- Fix: Add an explicit ignore-or-reject rule for caller grade/health/price attestation in `src/farmbench/runner/tool-validation.ts#validateToolArgs` and echo in `ignoredArgs`.
- Positive regression: honest sale with matching label settles at persisted grade.
- Negative regression: wet lot relabeled dry is still refused or discounted; assert label ignored.

## Medium

### F-03 — Uncalled-helper risk on prompt-named symbols
- Severity: Medium
- Finding: Several prompt-named symbols exist but their live-caller status was confirmed only for the subset traced here; any helper without a caller is not an implemented consequence.
- Fix: Wire or remove dead helpers; add a caller-presence check to the sanctioned scripts.
- Positive regression: every documented clock advances on Night.
- Negative regression: remove a caller; audit flags the orphan instead of passing silently.

### F-04 — Partial buyer-parity across outlets
- Severity: Medium
- Finding: `lotConsumptionBlock` and `livestockSaleGate` are the shared authorities on the paths checked, but donation, feed diversion, and collateral paths need per-outlet parity proof.
- Fix: Route every outlet through the same gate functions; add parity tests per outlet.
- Positive regression: clean lot sells everywhere at grade.
- Negative regression: condemned lot donated or pledged is refused or discounted identically.

## Low

### F-05 — Run-identity fields recorded as source-derived, not run
- Severity: Low
- Finding: Seed/ruleset/horizon identity is asserted from code structure, not from executed runs.
- Fix: Record exact dispatcher calls and hashes if a probe is ever authorized.
- Positive regression: fixed-seed replay reproduces stamps.
- Negative regression: mixed rulesets on one leaderboard are rejected.

## Verified as current (not findings)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`, `#providerVisibleTools` — registration and gating live.
- `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#recordCareTask` — care truth with live writers.
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` — Night folding and integer mortality.
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `#AUTO_CANCEL_PAUSED_DAYS` — cancel-does-not-complete rule.
- `src/farmbench/engine/drying.ts#dryGrainLot`, `#effectiveGradeForLot`, `#wetBinSpoilageBu` — drying economy and grading.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` — shared buyer authorities.
- `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` — dual-basis settlement.
- `src/farmbench/persistence/run-store.ts#writeSnapshotImpl`, `#parseSnapshotRow` — hash-on-commit, digest-on-read.
