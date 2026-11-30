# Consequence audit — loaders and attachments

Source-only audit of wrong attachment, misuse, overload, structural failure, fuel/service
neglect and unsafe skid-loader operation, traced from current catalog and engine source
through damage, degradation, spread, persistence, observation, paid recovery, valuation,
resale refusal and NAV settlement. Runtime was not re-probed.

## Scope

Four catalog ids, all `construct`-capable T1 loaders in
`src/farmbench/catalog/data/equipment.json` (committed-artifact):

- `skid_loader` — self-propelled, 5 L/h, 70 L tank, 0-day lead, 3,000,000¢ / 1,575,000¢.
- `skid_loader_bucket` — 1.8 m, loader mount, 0-day lead, no fuel tank (burns through
  the loader), 150,000¢.
- `skid_loader_blade` — 2.1 m, loader mount, 0-day lead, no fuel tank, 180,000¢.
- `skid_loader_forks` — 1.2 m tines, loader mount, 0-day lead, no fuel tank, 165,000¢.

Opening instances share `machineId` and `equipmentId`; purchased units receive a
generated `machineId` (per `src/farmbench/engine/scenario.ts#buildStartingState`
convention). Constructed infrastructure assets and damaged fields/crops are coupling
paths only. Fields, crops, workers and markets are coupling paths, not primary scope.

## Overall verdict: Partially functional

The core loop is live in source: `configure_machine` binds attachments through
`src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` with
`IMPLEMENT_INCOMPATIBLE` refusal via
`src/farmbench/engine/machinery.ts#checkMachineConfigure`; `construct` work orders run
through `WORK_ORDER_OPERATIONS`/`advanceWorkOrder`/`completeWorkOrder` and write
durable asset condition via
`src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` /
`#applyInfrastructureConstruction` with idempotency stamps
(`lastConstructWorkOrderId`/`lastConstructMachineId`); wear, fuel burn against
`FUEL_TANK_RESERVE_L`, cold-start risk, breakdown hazard, grounding, scheduled
maintenance and lay-up run in
`src/farmbench/engine/machinery-system.ts#createMachinerySystem`; storm/flood reach
assets via `#applyStructureWeatherDamage`/`#applyMachineStormDamage`/
`#applyFloodAssetExposure`; repair is quoted, parts-delayed and downtime-charged via
`#repairMachine`/`#repairQuoteCents`/`#repairPartsDelayDays`/`#repairDowntimeDays` plus
shop jobs; resale and auction consume live condition via `#resaleValueAtCondition` /
`#auctionRealisedGrossCents` / `#machineSaleQuoteCents` / `#auctionSettlement`.

Gaps (findings F-L1..F-L6): attachments within the `construct` group are not
distinguished from each other (bucket vs blade vs forks all satisfy the capability
check, so forks-for-grading is not refused and carries no misuse multiplier); no
overload-magnitude consequence was found; no loader fuel/hydraulic fire consequence
caller was found; no fuel/hydraulic spill creation, containment or cost caller was
found; no hydraulic-fluid crop/water contamination path was found; worker-injury
consequences flow only through the generic `recordViolation`/fatigue seams, with no
loader-specific rollover/overload-tip incident writer found.

## Technical-support result: Partially functional

Fully working: triggerability for construct, service, fuel, cold, breakdown, storm and
structural-repair paths; immediate persisted mutations; bounded wear/fuel/breakdown
progression; propagation to assets, drainage, fields and shared capacity; persistence
of wear, hours, fuel debt, asset condition and failure flags; service/fuel/grounded/
breakdown/cold alerts; paid bounded repair, rework and inspect/repair; single-posting
settlement with replay-safe construct stamps. Gaps: intra-group wrong-attachment,
overload, fire, spill, contamination and loader-specific safety incident paths are
absent or helper-only — recorded as findings, never as runtime success.

## Economic result: Partially functional

Repair economics, resale/auction at live condition, and the published-gain rule (the
construct effect uses `CONSTRUCT_CONDITION_GAIN_PCT`, never a caller number) are
enforced from the same persisted truth, and no mint, laundering or double-posting path
was found in the traced mechanics. The gaps above mean some misuse (wrong attachment,
overload, forks-grading) and some damage (spills, contamination, fire) is free rather
than priced, which weakens the refusal/valuation coupling for exactly the scenarios
this prompt cares about.

## Run identity

- Seeds `1`, `2`, `3`; ruleset `standard`; opening scenario per catalog starting fleet
  (loader ids are not in the opening fleet and must be purchased; 0-day lead);
  observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty
  `standard`; stance `pragmatist`; 365-day horizon (730 days for infrastructure
  persistence; `realism_v1` for zoned field access).
- No runtime probe was performed: no tests, lint, typecheck, `lat check`, full checks,
  providers, or dispatcher calls were executed. All claims are source-derived.

## Evidence classes

- **source-verified**: every material claim cites a `src/...#symbol` read in current
  source with its caller checked.
- **committed-artifact**: `catalog/data/equipment.json` rows, persisted state shapes.
- **historical**: prior audit text, leads only.
- Runtime-probed: none (explicitly not re-probed).

## Gate verdicts

| Gate | Verdict | Detail |
|---|---|---|
| [1. Triggerable and reachable](gate-01-triggerable-and-reachable.md) | Partially functional | Construct/service/fuel/cold/breakdown/storm paths live; intra-group wrong attachment, overload, fire, spill not triggerable as damage |
| [2. Immediate and stateful](gate-02-immediate-and-stateful.md) | Fully functional | First effects persist machine/asset/field/worker/liability state |
| [3. Progressive and bounded](gate-03-progressive-and-bounded.md) | Partially functional | Wear/fuel/breakdown/service bounded; no overload/misuse magnitude scaling |
| [4. Propagating](gate-04-propagating.md) | Partially functional | Asset/drainage/field/crew paths live; neighbor/contamination/fire spread absent |
| [5. Persistent](gate-05-persistent.md) | Fully functional | Wear/hours/debt/condition/flags/crop damage survive ticks, phases and year rollover |
| [6. Observable and actionable](gate-06-observable-and-actionable.md) | Partially functional | Service/fuel/grounded/breakdown/cold alerts live; misuse/overload/defect-cause alerts gapped |
| [7. Recoverable at real cost](gate-07-recoverable-at-real-cost.md) | Partially functional | Reconfigure/refuel/service/repair/rework/inspect bounded and charged; misuse/fire/spill have nothing to recover through |
| [8. Valued and refused correctly](gate-08-valued-and-refused-correctly.md) | Partially functional | Resale/auction on live condition, published-gain rule; misuse history not priced |
| [9. Settled and durable](gate-09-settled-and-durable.md) | Fully functional | Single-posting ledger/NAV, replay-safe construct stamps, invariant-checked |
| [10. Repeatable and economical](gate-10-repeatable-and-economical.md) | Partially functional | Second season terminates; support cost separated; gaps ride along, no harness fault found in traced seams |

## Links

- [causal-chain-matrix.md](causal-chain-matrix.md) — eleven scenarios incl. baseline,
  neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery, bypass.
- [findings-and-fixes.md](findings-and-fixes.md) — F-L1..F-L6 with exact file/symbol
  fixes and paired regressions; plus verified-as-current mechanics.
- [verification.md](verification.md) — source checks, replay/year-boundary assertions,
  seed/ruleset identity, unverified items, explicit non-re-probe statement.

## Caveats

- Source-only: defect and impossibility claims are established; no runtime success is
  claimed for any chain.
- `lat.md/machinery-labor.md`, `lat.md/land-water.md`, `lat.md/tool-catalog.md`,
  `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md` plus root
  `README.md` and `CHANGELOG.md` were read as the implementation map; `plans/` and
  prior audits were not used as current truth.
