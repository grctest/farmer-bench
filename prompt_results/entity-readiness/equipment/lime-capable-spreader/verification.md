# Verification

Pass date: **2026-12-29**. Audited tree at `/workspace/farmer-bench`, working
tree read-only for this pass (no `src/`, tests, catalogs, config or `lat.md/`
modified).

## Method

1. Read the design docs first: `lat.md/machinery-labor.md`,
   `lat.md/scheduler.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/crops.md`,
   `lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/weather.md`,
   `lat.md/finance.md`, `lat.md/events-markets.md`, `lat.md/tool-catalog.md`,
   `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, plus root `README.md`
   and `CHANGELOG.md`. No `plans/` or `deferred/` were used for current status.
2. Re-derived each stage from current source, following
   `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
   `availableToolsForState` → handler → engine mutation → scheduler/Night →
   `buildObservation` → ledger/scoring → `assertStateInvariants`.
3. Recorded evidence class for every material claim. No runtime probe was run
   (not authorized in this task); no claim of runtime success is made.

## Evidence-class distribution

| Class | Count / use |
|---|---|
| `source-verified` | all stage checks and all six findings |
| `source-derived arithmetic` | two resale round-trip figures (Stage 11) and the cost table (Stage 13) |
| `runtime-probed` | **none** |
| `committed-artifact` / `historical` | none used to establish status |

## Anchor resolution check

A scripted grep over the cited `src/...ts#symbol` anchors returned **60/60
distinct anchors resolved** and **0 missing files** (one duplicated typo entry
excluded from the count). Every cited `lat.md/...` document exists. Zero-caller
anchor check: the cited engine helpers named in the prompt are called by a live
handler or tick path, except where this report records an intentional advisory
(`partsLeadDays` / `winterisationDue` are advisory-only by design, and are noted
as such in `lat.md/machinery-labor.md`).

## Fixed-seed probe parameters (recorded, not executed)

- seed: `farmbench-spreader-2026`
- ruleset: default (`runConfig` realism defaults)
- opening scenario: standard 365-day crop farm, at least one acidic field
  (pH ~5.6) with a soil test available, one tractor with ≥75 hp, lime inventory
- horizon: 365 days / 4 phases a day
- authorization: **none received**; so runtime behavior is marked
  *not re-probed*.

## Per-stage status summary

| Stage | Verdict | Evidence class |
|---|---|---|
| 1 Identity/catalog/discovery | Fully functional | source-verified |
| 2 Acquisition cash/lease/lead/used | Fully functional | source-verified |
| 3 Factory option & compatibility | Partially functional (F04) | source-verified |
| 4 Field conditions | Partially functional (F03/F05/F06) | source-verified |
| 5 Settings/calibration | Partially functional (F01) | source-verified |
| 6 Operation/capacity/refuel | Partially functional (F02/F05) | source-verified |
| 7 Wear/service/breakdown | Fully functional | source-verified |
| 8 Repair/parts | Fully functional | source-verified |
| 9 Winter lay-up/cold start | Fully functional | source-verified |
| 10 Crop/enterprise interaction | Partially functional (F03) | source-verified |
| 11 Resale/auction/NAV | Fully functional | source-verified |
| 12 Failure modes/recovery | Partially functional (F04) | source-verified |
| 13 Profit/invariants/repeatability | Not verified (runtime) | source-verified structure; no run |

## Key literals verified

| Literal | Value | Where |
|---|---|---|
| catalog price | 2,400,000¢ (used 1,260,000¢) | `catalog/data/equipment.json` |
| lease | 54,000¢/month (12 months) | `equipment.json`; `lease_machine` |
| lead time | 7 days (used: 0) | `equipment.json`; `equipmentLeadTimeDays` |
| tier / power / width / op | T1 / 75 hp / 12.2 m / `fertilize` | `equipment.json` |
| kit | 60,000¢, 400 kg, requires `fertilize` | `MACHINE_FACTORY_OPTIONS` |
| attach/travel | 0.5 h / 8 kph | `ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH` |
| weather wear | mud ×2.5, frozen ×1.6, forced ×1.5 | `weatherWearMultiplier` |
| cold wear | 4.0 vs 0.5 | `COLD_WEAR_MULTIPLIER`, `machinery-system` |
| service interval | 100 h / 500 km | `MACHINE_SERVICE_INTERVAL_HOURS`, `MACHINE_SERVICE_DISTANCE_KM` |
| grounding | condition < 40 | `GROUNDED_CONDITION` |
| fuel | 120¢/L + 15¢, 2% ≥500 L, 5% ≥1,000 L, 5 L reserve | `fuel-pricing.ts`, `FUEL_TANK_RESERVE_L` |
| repair | parts 0/5/2, downtime 2/4, express ×1.5, yard half cash | `repairPartsDelayDays`, `repairDowntimeDays`, `repairQuoteCents` |
| lay-up | 8,500¢ | `MACHINE_LAY_UP_COST_CENTS` |
| cold exposure cap | 8%/night | `machineColdExposureLossPct` |
| cold-start risk | 0.25 summer diesel in freeze | `COLD_START_UPSET_PCT`, `coldStartFailureRisk` |
| pH band / neutral | [6, 7] / 6.8 | `PH_OPTIMAL_BAND`, `LIME_NEUTRAL_PH` |
| auction fees | 3% + 15,000¢; ±10% noise; 7,500¢ relist | `AUCTION_*` constants |
| breakdown | min(0.25, 0.01 + 0.15 × cond × hours), cap 0.6 | `breakdownHazard`, `machineBreakdownProbability` |

## What would prove runtime success

A minimal fixed-seed public-dispatcher probe (explicit operator authorization
required): create the fixture, call `apply_lime` and advance four phases,
assert `field.soil.ph` rose, one `fertilizer` ledger line, `field.lime.status`
persisted, and `assertStateInvariants` holds; then `lay_up_machine` in winter,
`unlay_machine`, and `sell_machine` / `settle_machine_auction`; assert NAV counts
the asset or proceeds once. A second probe should assert a `HOPPER_EMPTY` /
refill path after F02 is fixed.

---

# Remediation verification pass — 2026-01-02

The original 2026-12-29 audit evidence above is preserved. This pass implemented
the six findings and verified them with targeted tests.

## Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-lime-capable-spreader.test.ts` | 33 pass, 0 fail (includes new LCS-F01..F06 regressions) |
| `bun test tests/unit/entity-readiness/inputs-lime.test.ts` | 20 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-lime-ph-farmer.test.ts` | 14 pass, 0 fail |
| `bun test tests/vra-schema.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/runner/soil-nutrient-dispatcher.test.ts -t "lime gate"` | 2 pass, 0 fail |
| `bun test tests/unit/engine/lime-advice-observation.test.ts` | 3 pass, 0 fail |
| `bun test tests/unit/engine/enh-input-market-honesty.test.ts` | 12 pass, 1 fail (pre-existing, unrelated: `manage_sprayer` ignoredArgs) |
| `bun test tests/unit/engine/implementation-gaps-closure-phase3.test.ts` | lime apply test passes; 7 pre-existing, unrelated failures in long farming scenarios |
| `bunx biome check <touched files>` | no errors in changed code (pre-existing warnings remain) |
| `bun run lat check` | 334 pre-existing repo-wide errors; none reference `machinery-labor.md` or lime |

## Runtime-probed evidence now recorded

- **F01** — `fertilise_field` with a condition-45 spreader settles at the worn
  rate: `uniformityFactor` 0.67, `actualRateLbPerAcre` 67; caller
  `wornSpreader: false` is echoed in `ignoredArgs` and cannot override.
- **F02** — a 400 kg / 1 acre lime order books with `hopperLoads: 1`; a 2 t/ac ×
  20 acre request is refused with `LIME_HOPPER_CAPACITY_EXCEEDED`, `hopperLoads`
  100 and `enablingTool: 'apply_lime'`.
- **F03** — pH 6.6 and pH 7.5 are refused with `LIME_AGRONOMIC_WINDOW_CLOSED`
  (`enablingTool: get_soil_status`); an acidic field with a stale lime record
  books and publishes `agronomicEnablingTools: ['soil_test']`.
- **F04** — auto-binding a kitted spreader on the 75 hp tractor yields an
  `areaRateAcH` matching the 12.2 m catalog width; a spreader with no power unit
  returns `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine`.
- **F05** — one `runScheduler` tick on a 40 acre lime pass gives 0.8167× the
  progress of a 100-condition spreader, matching `machineWorkRateFactor(45)`.
- **F06** — `applyLime({ph: 6.9}, 2)` leaves pH at 6.9.

## Environment-limited / residual

- No fixed-seed 365-day season run was executed (out of scope for the
  environment-limited verification instruction); economic viability remains
  unprobed beyond the unit/scheduler evidence above.
- Full `soil-nutrient-dispatcher.test.ts` still has 4 pre-existing unrelated
  failures (plough flag, compaction physics, split-N note, MRTN credits) and
  full `implementation-gaps-closure-phase3.test.ts` has 7 pre-existing failures;
  none touch the lime paths exercised here.
