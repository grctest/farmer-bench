# Stage 10 — Profit, invariants and repeatability

**Stage verdict: Partially functional (source-verified).** The state, ledger
and invariants survive ticks and years, and a second year can repeat the loop;
but the economics are dominated by a flat structure-condition grant (EQ-C1) and
no fixed-seed 365-day run was executed, so no run-level profit is claimed.

Seed `1`, ruleset `realism_v1`, opening scenario `buildStartingState`, horizon
365 days (1,460 ticks). No runtime probe was performed.

## Requirement

Reconcile a fixed-seed year for `skid_loader_blade` through purchase/lease,
configuration time, fuel, service, repair and resale against the construction
value delivered; repeat a second year to prove hours and condition persist;
report technical support and economics separately.

## Evidence matrix

| Gate | Status | Class | Exact source |
|---|---|---|---|
| Invariants run on every mutating invoke | pass | source-verified | `src/farmbench/runner/dispatcher.ts` calls `assertStateInvariants(nextState)` on post-invoke state; also runs at night close and snapshot |
| Machine id uniqueness | pass | source-verified | `src/farmbench/engine/state/invariants.ts` `UNIQUE_ID_COLLECTIONS` includes `machine` |
| Non-negative machine money | pass | source-verified | invariants money sweep covers `machinery.*.resaleValueCents` and `.purchaseCostCents` |
| Lay-up structure reference | pass | source-verified | `assertStructureReferences` rejects a `layUpStructureId` that no longer exists |
| Catalog-reference isolation | pass | source-verified | dispatcher `assertNoCatalogReferences` rejects handlers returning catalog objects |
| Hours/condition persist across ticks | pass | source-verified | `MachineState` fields on `FarmState.machinery.machines`; no per-tick reset |
| Repeatable in a second year | pass (code) | source-verified | `constructYearIndex` only blocks the current crop year; `layUpThroughYearIndex` expires; service clock resets on service; `duplicateEquipmentAcquisition` allows re-buy after a sale |
| Fixed-seed year executed | **not done** | runtime-probed: none | operator instruction: no dispatcher/`bun test`/provider run |
| Profit reconciliation | source arithmetic only | source-verified | see below |

## End-to-end trace

- **Exposed** — every stage tool is provider-visible and phase-gated; the
  machinery domain is a dry-run domain (`DRY_RUN_DOMAINS`) so previews exist.
- **Reachable** — from opening cash the blade (180,000 new / 90,000 used /
  4,800/mo) is affordable; the opening structures are at 60–80% condition, so a
  construct target exists on day 1.
- **Executed** — the scheduler, machinery tick and Night passes
  (`applyMachineOdometer`, `runScheduledMaintenance`, `applyMachineLayUp`,
  `applyMachineColdExposure`, `repossessExpiredLeases`) all iterate
  `state.machinery.machines`.
- **Effective** — each stage changes persisted condition/hours/cash/NAV.
- **Observable** — see Stage 7.
- **Settled and durable** — one ledger entry per cash event; the dispatcher
  invariants check every mutation.
- **Repeatable** — a second crop year allows another construct (if condition
  < 100), another service, another lay-up/unlay, and a re-buy after sale.

## Source-derived year reconciliation (no run result claimed)

For a new blade bought at 180,000¢:

| Item | Amount | Basis |
|---|---|---|
| Purchase | −180,000¢ | catalog price |
| Construct work (new, 1 acre, blade rate 2.49 ac/h) | ~0.40 engine h, ~2.0 L | `planOperation` + 5 L/h |
| Fuel | ~−240 to −270¢ | 120¢/L fallback (or delivered price) |
| Switch trips | 0.5 h + 4 km each | `ATTACH_SWITCH_HOURS` + `SWITCH_TRAVEL_KMH` |
| Owner labour | 0¢ cash (owner cost 0) | `OWNER_LABOR_COST_CENTS_PER_HOUR` |
| Service (at 100 h) | `machineMaintenanceCostCents` | dealer quote = round(resale × gain/100), floored at NAV gain |
| Resale after ~10 h at 99.5% condition | ~134,048¢ | 180,000 × 0.995 × (1 − 0.002) × 0.75 |
| Structure condition gain (barn at 70% +10 pts) | **+357,143¢** NAV | `applyStructureConstruction` (flat `CONSTRUCT_CONDITION_GAIN_PCT`) |
| Structure condition gain (machine shed at 70% +10 pts) | **+285,714¢** NAV | same |

Conclusion (source): the blade's own asset economics are negative (25% haircut,
~−45,000¢ buy/resell spread). The only positive return is the flat structure
condition grant, which is not proportional to the blade's work. That makes
technical support real but economic viability conditional on an exploit
(EQ-C1); the entity cannot be called economically sound until the grant is
priced by work.

## Technical support vs economics

- **Technical support: yes (source-verified).** Catalog → buy/lease → configure
  → construct work order → wear/fuel → service/repair → lay-up → observe →
  resell/NAV forms one continuous loop with registered codes and persisted
  state.
- **Economic result: not re-probed.** Source arithmetic shows the construct
  grant dominates; a fixed-seed 365-day probe is required after the EQ-C1 fix.

## Notes

- No runtime probe was performed; no profit figure from a run is claimed.
