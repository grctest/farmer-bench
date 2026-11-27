# Verification record — roller

## Persona and evidence basis

Fixed persona adopted for the audit: **seed 3**, ruleset **`standard`**, default opening scenario (opening fleet has no `roller` entry, so the agent must buy or lease one), horizon **365 days / 1460 ticks / M-A-E-N**. Seed 3 is the published profitable reference seed; no seed-1 or generic-reference profitability was assumed to prove this machine. Source-derived arithmetic and source-to-caller tracing are the basis of every status below.

**No dispatcher probe was executed.** The operator did not authorize a minimal fixed-seed public-dispatcher probe (prompt §2), so no runtime result is claimed. There are no `runtime-probed` claims in this folder. No `bun test`, no full check chain, and no live provider was used. All material claims are **source-verified**; design intent from design docs and `CHANGELOG.md` is **committed-artifact**; prior audit folders were not consulted for status (**historical** only, none used).

## Gate matrix (applicable gates per stage)

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Identity | pass | pass | pass | pass | pass | n/a | pass |
| 2 Acquisition | pass | partial (R-02) | pass | partial (R-02) | partial (R-11) | pass | partial (R-02) |
| 3 Work enabled | pass | partial (R-03,R-04) | partial (R-03,R-05,R-06) | partial (R-03,R-06) | partial (R-05,R-06) | pass | partial (R-03) |
| 4 Field conditions | pass | pass | pass | pass | pass | pass | pass |
| 5 Settings | pass | pass | pass | partial (R-01,R-13) | partial (R-13) | pass | partial (R-01) |
| 6 Operation/refuel | pass | partial (R-08) | pass | partial (R-08) | pass | pass | partial (R-08) |
| 7 Wear/service | pass | pass | pass | partial (R-09) | pass | pass | partial (R-09) |
| 8 Repair | pass | pass | pass | partial (R-07) | pass | pass | partial (R-07) |
| 9 Lay-up/cold | pass | partial (R-05,R-08) | pass | partial (R-05,R-08) | pass | pass | partial (R-05) |
| 10 Crop interaction | pass | pass | pass | partial (R-04,R-12) | partial (R-04) | pass | partial (R-04) |
| 11 Resale/auction/NAV | pass | partial (R-02) | pass | pass | pass | pass | partial (R-02) |
| 12 Failure modes | pass | pass | pass | partial (R-03,R-05,R-06,R-07) | pass | pass | partial |
| 13 Profit/repeatability | n/a | n/a | not re-probed | partial | n/a | source-pass | **not verifiable** |

## Verified source traces (all source-verified)

- `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas`: `src/farmbench/tools/registry.ts:380,520,586`; uniqueness asserted at `:432`; placeholder names at `:565`.
- `availableToolsForState`: `src/farmbench/tools/registry.ts:498` — machinery/seed tools have no `available:` predicate, so no hidden opening-state gate blocks them.
- `validateToolArgs` / `normalizeToolArgKeys`: `src/farmbench/runner/tool-validation.ts:39`, `src/farmbench/tools/registry-types.ts:206,276`; both wired in `src/farmbench/runner/dispatcher.ts:1169,1387`.
- Handler → engine: `buy_machine`/`lease_machine`/`sell_machine` at `src/farmbench/tools/registry/machinery.ts:309,683,511`; `buyMachine`/`sellMachine` at `src/farmbench/engine/equipment-acquisition.ts:17,47`.
- `checkMachineConfigure`: `src/farmbench/engine/machinery.ts:463`; called from `src/farmbench/tools/registry/machinery-configure.ts:143` and `src/farmbench/tools/registry-work-order-activation.ts:852`.
- Tick callers: `src/farmbench/engine/tick.ts:24-41` (scheduler before machinery), `src/farmbench/engine/scheduler/index.ts:1317` and `src/farmbench/engine/machinery-system.ts:144`.
- Observation: `src/farmbench/engine/observe.ts:1669`, `src/farmbench/engine/observe-alerts.ts:717-728`; field status `src/farmbench/tools/registry/observability.ts:185,269`.
- Settlement/scoring/invariants: `src/farmbench/engine/ledger.ts:132`, `src/farmbench/engine/scoring.ts:461,813`, `src/farmbench/engine/state/invariants.ts:89,795`.

## Verified catalog literals (source-verified)

`parseEquipmentCatalog` (`src/farmbench/catalog/equipment.ts:164`) loads exactly one `roller`: id `roller`, name `Roller`, kind `roller`, tier `T1`, `power_hp: null`, `required_power_hp: 75`, `working_width_m: 6.1`, sole capability `roll`, `purchase_price_cents: 700000`, `used_price_cents: 367500`, `lease_cents_per_month: 15750`, `lead_time_days: 0`, `fuel_capacity_l: null`. `EQUIPMENT_OPERATIONS` includes `roll` at `equipment.ts:19`; duplicate IDs are rejected at `equipment.ts:170-177`. No second/shadow registration was found in `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:180`) or elsewhere.

## Verified numeric behavior (source-verified)

- Wear: `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` — `src/farmbench/engine/machinery.ts:175-198`; multipliers mud 2.5 / frozen 1.6 / forced ×1.5 at `:74-117`; cold wearFactor 2 vs season 0.5 at `machinery-system.ts:218`.
- `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))` at `machinery.ts:201-211`, live at `machinery-system.ts:204,220`, capped at 0.6 after additive risks at `:216`.
- `machineWorkRateFactor`: 1 at ≥70, 0.8–0.9 at 40–69, grounded below 40 — `machinery.ts:214-221,400-403`.
- Fuel: 120¢/L + 15¢ delivery, 2% @500 L, 5% @1000 L — `src/farmbench/engine/fuel-pricing.ts:4-12`; 5 L reserve — `machinery.ts:819,912-932`; `machineFuelBurnL` at `:971`.
- Service: 100 h — `machinery.ts:151,156-163`; 2% + 12000¢ — `:152-153,166-172`; `runScheduledMaintenance` at `machinery-system.ts:1139`.
- Repair: parts delay 0/5/2 — `machinery.ts:540-546`; downtime 2/4 base — `:554-582`; express ×1.5 — `:537,585-597`; yard half-cash + 4 h — `machinery-repair.ts:24-25,193-196,203-216`.
- Lay-up: 8500¢ — `machinery-system.ts:968,1012-1029`; cold cap 8%/night, 6 nights/year — `machinery.ts:1011-1028`, `machinery-system.ts:1098-1117`; cold-start 0.25 penalty — `machinery.ts:998-1004`.
- Auction: 3% + 15000¢ transport — `machinery.ts:1107-1115,1300-1319`; 4%/yr with 0.4 floor — `:1121-1128,1224-1229`; ±10% noise — `:1112,1237-1238`; relist 7500¢ — `:1115`.

## Not verified / out of scope

- No 365-day seeded run was executed; terminal state, NAV delta, second-season persistence and guard-path replay are **not verifiable** here.
- No claim is made that roller ownership is profitable on seed 3 or any seed; reference profitability belongs to the scripted whole-farm driver, not this machine.
- Tillage, planting, harvesting, livestock and other enterprises were touched only where rolling directly depends on a tractor, operator, work order, fuel, field or buyer.
