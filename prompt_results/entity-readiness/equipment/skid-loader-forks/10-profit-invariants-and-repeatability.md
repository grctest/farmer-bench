# Stage 10 — Profit, invariants and repeatability

Question: reconcile a fixed-seed year for `skid_loader_forks` (purchase/lease,
configuration time, fuel, service, repair, resale) against the construction
value delivered; repeat a second year to prove hours and condition persist;
report technical support and economics separately.

## Verdict gate

**Not evidenced economically**; **partially supported technically**
(source-verified). No fixed-seed dispatcher run was performed.

## Evidence matrix

| Gate | Fact | Source symbol | Evidence |
|---|---|---|---|
| Invariants run | `assertStateInvariants(nextState)` runs on post-invoke state in the dispatcher; `assertNoCatalogReferences` also runs | `src/farmbench/runner/dispatcher.ts` (line ~1660) | source-verified |
| Unique ids | Machine, work order, notice, scheduled, structure ids swept; `workOrderIdSequence` must not lag live ids | `src/farmbench/engine/state/invariants.ts#UNIQUE_ID_COLLECTIONS`, `#assertUniqueIds` | source-verified |
| References | Work-order machine/operator references must exist; laid-up machine shed must exist; structure resale/condition finite | `invariants.ts` | source-verified |
| Snapshot durability | `MachineState` persisted in `state.machinery.machines`; snapshots survive tick/phase/year boundaries (no year-index reset of condition/hours) | `state/land-state.ts`; `machinery-system.ts` | source-verified |
| NAV inclusion | Machinery bucket = sum of `resaleValueCents`; forks is its own row, not folded into loader | `scoring.ts#collectRawSums` | source-verified |
| Year rollover | `constructYearIndex` and `layUpYearIndex` are compared against `clock.yearIndex`, so a new year re-enables one construct per structure and one lay-up; `lastConstructWorkOrderId` still blocks replay of the same order | `infrastructure-assets.ts#applyStructureConstruction`; `machinery.ts#machineLaidUpForYear` | source-verified |
| Acquisition economics (catalog) | New 165,000¢; used 82,500¢; lease 4,400¢/month × 12 = 52,800¢; owner time 0.25 h per buy/lease; lead 0 days | `equipment.json`; `equipment-acquisition.ts#EQUIPMENT_ACQUISITION_OWNER_HOURS` | source-verified |
| Operating economics (source-derived) | Fuel 5 L/h × diesel base 120¢/L = 600¢/h (plus terrain uplift); wear 0.1 × wearFactor per hour of condition (0.05/h base); resale = `realisticResaleValueCents` (condition × full-basis, hours/age haircut) | `equipment.json`; `products/fuel.json`; `machinery.ts#applyMachineWear`, `#realisticResaleValueCents` | source-verified |
| Construction value delivered | +10 condition points per structure per crop year, worth 10% of `structure.fullResaleValueCents`/derived basis, independent of hours/area/attachment | `infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT`, `#applyStructureConstruction` | source-verified |
| Service economics | `machineMaintenanceCostCents` = max(dealer quote to 100, NAV uplift); repair quote from resale basis; parts delay 0/2/5 days | `machinery.ts#machineMaintenanceCostCents`, `#repairQuoteCents`, `#repairPartsDelayDays` | source-verified |
| Failure/rollback | Refusals return unchanged state; no ledger post; invariants reject corrupt post-state | `dispatcher.ts`; handlers | source-verified |

## Source-derived reconciliation (illustrative only — not a probe)

For one completed construct order on a 1-acre field with the forks bound to a
skid loader:

- Weather/base wear: hours ≈ 1 ac ÷ (1.2 m × 6 kph × 0.8 efficiency) ≈ 0.70 h;
  wear ≈ 0.70 × 0.5 × 0.1 = 0.035 condition points (base); 4× if frozen.
- Fuel: loader power unit 5 L/h × 0.70 h = 3.5 L ≈ 420¢ at base diesel.
- Reward: +10 structure condition points ≈ 10% of the structure's
  full-condition resale basis (structure-dependent; no hours/area pricing).
- The attachment's own condition stays near full; resale quote is condition ×
  full basis minus age/hours haircut; the forks does not carry the structure's
  value and cannot perform the gain itself once the structure has been
  constructed this year.

Because the gain is flat, the reward/cost ratio is dominated by the structure
basis and is not constrained by the attachment. This is the economic form of
`F-SLF-01`.

## Repeatability (second year)

- `constructYearIndex` is the current `clock.yearIndex`, so on a new year the
  per-structure cap resets and a second construct job can add another 10
  condition points; the same `workOrderId` cannot replay.
- `lastServiceEngineHours`/`engineHours`/`condition` persist across the year
  boundary; `applyMachineOdometer` ran unconditionally in year 1.
- `laidUp`/`layUpYearIndex` is compared to `clock.yearIndex`, so a prior-year
  lay-up does not block the new year.
- Conclusion: a second year works for another +10 per structure and continues
  the wear/service clock, but the attachment cannot generate more than 10 points
  per structure per year regardless of work.

## Technical support vs economics

- Technical support: **partially supported** — identity, acquisition,
  configuration (except sub-task gate), wear/grounding, service, resale/NAV and
  refusals trace to live holders; the construct reward is flat and
  same-year-repeat is a silent no-op; the loader safety gate is unreachable;
  observation is partial.
- Economic result: **not evidenced**. No fixed-seed 365-day run was executed, so
  no realised profit, terminal state or seed-specific viability can be claimed.
  Generic reference profitability is not evidence for this entity.

## Evidence class

source-verified only; runtime behaviour not re-probed.
