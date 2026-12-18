# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable** (source-wired and invariant-bounded, but no fixed-seed 365-day run was executed; the operator skipped the optional dispatcher probe).

## Public tool / action and schema

Full public surface used by a utility-focused season: `refuel`, `manage_water_ops`, `manage_livestock action:'water'`, work-order create/activate/start, `sell_structure`, `repair_structure`, `get_observation`, `get_inventory`, `postLedgerEntry`-backed tools, `scoreFarmRun` via `get_nav_breakdown`. All registered once via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, admitted by `#providerVisibleTools`, phase/domain filtered by `#availableToolsForState`.

## Handler → engine mutation → persisted state (reconciliation ledger)

Source-derived reconciliation items (arithmetic on published constants, **not** a run result):

| Item | Authority | Source-verified behaviour |
|---|---|---|
| Diesel base | `machinery.ts#dieselQuoteCentsPerL` | catalog base or 120¢/L fallback, supply shock, macro coupling |
| Delivery fee | `fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L` | +15¢/L on delivered quantity |
| Bulk tiers | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` | 2% at 500 L, 5% at 1000 L, no stacking |
| Elevator premium | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` | +20¢/L on pump fills only |
| Reserve | `machinery.ts#FUEL_TANK_RESERVE_L` | 5 L floor; burn clamps above it |
| Burn | `machinery.ts#machineFuelBurnL` + `machinery-system.ts#createMachinerySystem` | debits persisted machine tank each work pass |
| Heater / ice-breaking | `water-operations.ts#installTroughHeater` / `#checkStockWater` | priced `repairs`/`utilities` postings |
| Wear / storm / flood | `structure-wear-night.ts#structuresWearNight`, `infrastructure-assets.ts#applyStructureWeatherDamage`/`#applyFloodAssetExposure` | −0.5/30 days plus event condition loss, resale recomputed |
| Repair | `machinery-repair.ts#repair_structure` | priced `repairs`/`cash` posting once |
| Resale | `structures.ts#sell_structure` + `machinery.ts#auctionSettlement` | condition-scaled gross less 3% and 15,000¢ |
| NAV | `scoring.ts#structureNavBasisCents`/`#scoreFarmRun` | both utilities in `structures` bucket at book basis |

## Scheduler / Night caller

`src/farmbench/engine/tick.ts#runTick` runs the 16-system canonical order, advancing the four-phase clock and validating invariants after each tick; `src/farmbench/engine/scoring.ts#scoreFarmRun` produces terminal holding and forced-liquidation NAV marks; `src/farmbench/engine/ledger.ts#closePeriod` closes a year once.

## Observation / alert / ledger / NAV durability

`src/farmbench/engine/observe.ts#buildObservation` regenerates fuel/water observations from persisted state each phase; `src/farmbench/engine/ledger.ts#postLedgerEntry` keeps all cash/NAV deltas as balanced journal rows surviving reload; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state in `src/farmbench/runner/dispatcher.ts` (~1620) and after `runTick`. The two utilities' persisted rows (`scenario.ts#STRUCTURES`) survive the year boundary because state is carried forward, not regenerated (FS-FUEL-INVARIANT notes no utility-specific conserved-litre assertion).

## Repeatability and guard paths

- Source evidence supports a second cycle: scheduled deliveries are idempotent by lot id, wear/repair/damage write condition through one recompute authority, and quote constants are re-derived from state each call. A day-365 delivery is a **source-derived impossibility**, not a runtime result (`machinery-logistics.ts#nextMorning`/`#deliveryOutsideHorizon` → `LIMIT_REACHED`).
- Guard paths fail safely in source (Stage 11), but no fixed-seed run was executed to confirm a 365-day run reaches terminal state without harness faults.

## Economic result

**Not established.** Source arithmetic shows the mechanics are priced, but:

1. No fixed-seed dispatcher run was performed, so neither technical season completion nor utility profitability is claimed.
2. Opening NAV anchors (300,000¢ / 500,000¢) exceed same-day cash realisation (276,000¢ / 470,000¢) by commission and transport — FS-OPEN-NAV.
3. Reference-year or scripted-driver profitability (`CHANGELOG.md` "only seed 3 remains profitable", and later rebalancing notes) is a committed artifact about a whole-farm script, **not** proof that these two utilities are profitable across seeds.

## Exact source symbol

`src/farmbench/engine/tick.ts#runTick`/`#CANONICAL_SYSTEM_ORDER` · `src/farmbench/engine/observe.ts#buildObservation` · `src/farmbench/engine/ledger.ts#postLedgerEntry`/`#closePeriod` · `src/farmbench/engine/scoring.ts#scoreFarmRun` · `src/farmbench/engine/state/invariants.ts#assertStateInvariants` · `src/farmbench/runner/dispatcher.ts` post-invoke validation.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Prices, tiers, fee, premium, reserve from persisted state | source-verified | quote/delivery helpers | Pass |
| Condition/damage/resale survive tick and year boundary | source-verified | `runTick`, `scoring.ts`, ledger | Pass |
| `postLedgerEntry`/`scoreFarmRun`/`buildObservation` called | source-verified | named symbols with live callers | Pass |
| Invariants cover fuel/water specifics | source-verified | `assertStateInvariants` general only | Partial — FS-FUEL-INVARIANT (Low) |
| Fixed-seed 365-day utility run reaches terminal state | not re-probed | no dispatcher probe authorized | Not verifiable |
| Second-year fueling/watering profitable | not re-probed / committed-artifact only | whole-farm reference artifact | Not verifiable |

Back to the [pack index](README.md).
