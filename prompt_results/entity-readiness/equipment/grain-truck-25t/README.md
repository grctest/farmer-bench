# FarmBench individual-entity audit — grain truck + trailer (25 short tons) (`grain_truck_25t`)

Overall verdict: **Partially functional**.
Technical support: **Partially functional** (catalog identity, acquisition, wear/breakdown, repair, lay-up, elevator queue/settlement, auction and NAV are source-wired; the advertised 0.35 L/km distance fuel, 25-ton payload gate, 80,000 lb GVW / Feb–Apr spring-axle limit, 500 km service clock and contractor-haul fallback are not).
Economic result: **Not verifiable from source alone** (no dispatcher probe authorized). Source-derived cost drivers are real — 4,000,000¢ new / 2,100,000¢ used / 90,000¢ monthly lease, 7-day lead, 120¢+15¢/L diesel with bulk tiers, freight, queue idle, 8,500¢ lay-up, 3% auction commission + 15,000¢ transport — but fuel is metered at a 10 L/h fallback, not the published 0.35 L/km, so any source-derived cost reconciliation does not price the advertised truck.

## Audit basis

- Prompt: `plan-prompt/equipment-07-grain-truck-25t.md` (§1–§6).
- Persona framing: seed **3** (published profitable reference seed, to avoid assuming seed-1 profitability), ruleset **`standard`** (README default), opening scenario **canonical default opening fleet** (which starts this truck at condition 60 / 6500 h), horizon **365 days / 4 phases / 1460 ticks**. This framing is `committed-artifact` evidence only; **no dispatcher run was executed**.
- Design map read: all non-test `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`), root `README.md`, `CHANGELOG.md`. Current status taken from `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; **not** from `plans/` or `deferred/`.
- Source-first: every finding was derived from current `src/farmbench/**` before consulting any prior audit. No prior grain-truck audit folder exists; sibling equipment audits were read only for document structure.
- Runtime: **not re-probed**. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read directly from current `src/` at the cited `file:line`. |
| `committed-artifact` | Dated design/state document (`lat.md/`, `README.md`, `CHANGELOG.md`) or committed catalog data. |
| `runtime-probed` | Result of an executed dispatcher/engine call. **None in this audit.** |
| `historical` | Prior audit or published reference figure; not proof of current source behavior. |

## Gate key

Exposed · Reachable · Executed · Effective · Observable+recoverable · Settled+durable · Repeatable+economical. A stage is *fully functional* only when all applicable gates pass. A helper, constant, state field or notice without a live caller is not a loop.

## Findings summary

Counts: **Critical 0 · High 2 · Medium 5 · Low 4** (11 total). Full fixes and positive/negative regressions in `findings-and-fixes.md`.

| ID | Severity | One-line defect |
|---|---|---|
| GT-001 | High | Published 0.35 L/km fuel rate is catalog-only; truck burn uses the 10 L/h kind fallback and never meters distance. |
| GT-002 | High | 80,000 lb GVW and Feb–Apr 15,000 lb spring-axle limits are re-exported constants with no live caller; overweight hauls are never refused. |
| GT-003 | Medium | 500 km service trigger and `machineServiceOverdue` are dead; odometer accumulation is `realism_v1`-only, so `standard` never records km. |
| GT-004 | Medium | Work-order binding checks fleet-wide capability, not the bound machine's; a tractor can be bound to a haul whenever any truck exists in the catalog. |
| GT-005 | Medium | `haul_load` consumes delivery bookings before work-order creation and returns the consumed state on a failed create. |
| GT-006 | Medium | `hire_contractor service=hauling|trucking` charges cash and wears an arbitrary machine but moves no grain — not a genuine out-of-service fallback. |
| GT-007 | Medium | `buildObservation` reads nonexistent `machine.fuelL`/`reserveL`; all machines report 0/0 and count as low reserve. |
| GT-008 | Low | `lay_up_machine`'s closed schema omits `machine_id` and `dry_run` although both are advertised by the domain/fallback surface. |
| GT-009 | Low | No trailer/load-securement seam and `get_machinery_status` never exposes the 25-short-ton payload; `tyrePressureKpa` is compaction-only. |
| GT-010 | Low | `DEFAULT_CAPACITY_RESOURCES.trucks = 1` floor means truck slots never bind when the owned truck is out of service. |
| GT-011 | Low | `buy_machine`/`lease_machine` handler factory-option arguments are absent from their generated schemas. |

## Stage index

| Stage | Document | Verdict | Failing gates / findings |
|---|---|---|---|
| 1 Identity, catalog, acquisition | `stage-01-identity-catalog-acquisition.md` | Partially functional | Observable (GT-009), schema parity (GT-011) |
| 2 Work enabled, compatibility | `stage-02-work-enabled-compatibility.md` | Partially functional | Effective (GT-002, GT-004) |
| 3 Field conditions, mud/frost/fuel | `stage-03-field-conditions.md` | Partially functional | Effective (GT-001) |
| 4 Settings and calibration | `stage-04-settings-calibration.md` | Partially functional | Effective/Observable (GT-009) |
| 5 Operation, capacity, refuelling | `stage-05-operation-capacity-refuelling.md` | Partially functional | Effective (GT-001, GT-005, GT-010) |
| 6 Wear, service, breakdown | `stage-06-wear-service-breakdown.md` | Partially functional | Effective (GT-003) |
| 7 Repair and parts | `stage-07-repair-parts.md` | Fully functional | — |
| 8 Winter lay-up and cold start | `stage-08-winter-layup-cold-start.md` | Partially functional | Observable (GT-008) |
| 9 Storage/handling interaction | `stage-09-storage-handling.md` | Partially functional | Effective (GT-006) |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Fully functional | — |
| 11 Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional | Effective/Observable (GT-002, GT-005, GT-007) |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional | Economic not verifiable (GT-001, GT-003) |

## Scope guardrails observed

Bins, elevators, buyers, dryer and contractors are traced only where a truck action depends on them (load, queue, unload, compliance gate, fallback). Contractor hauling is treated as capacity, not as a contractor-management simulation. Advisory-only helpers (`axleLimitLb`, `grossVehicleWeightLb`, `MACHINE_SERVICE_DISTANCE_KM`, catalog `payload_tons`/`fuel_l_per_km`) are reported as gaps rather than loops.

## Caveat on the 2,200,000¢ starting value

The catalog `resale_value_cents: 2200000` is consumed by NAV, but `engine/scenario.ts:346-372` seeds `fullConditionValueCents = 2,200,000 × 0.6 = 1,320,000` and `resaleValueCents = 2,200,000 × 60 × 0.6 / 100 = 792,000`. The 2,200,000¢ figure is a `committed-artifact` basis, not the literal opening NAV line; `scoring.ts:461-462` sums the seeded 792,000¢.
