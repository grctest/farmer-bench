# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/equipment-01-utility-tractor-75.md`.

Method: static source verification (`source-verified`). No runtime probe, no `bun test`.

## Ranking

**Critical** (core-loop blocker, state corruption, harness crash or money mint): none found.
**High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap): none found.
**Medium**: F-UT75-01, F-UT75-02.
**Low**: F-UT75-03, F-UT75-04, F-UT75-05, F-UT75-06, F-UT75-07.

## Findings

### F-UT75-01 — Medium — Used `utility_tractor_75` mints at a NAV basis far below its 1,470,000¢ price

- **Evidence class:** `source-verified` + `source-derived arithmetic`.
- **Where:** `src/farmbench/tools/registry/machinery.ts#buy_machine` (order 44), `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (line 569), `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (line 493), `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (line 122).
- **Observation:** A used purchase stamps `fullConditionValueCents = equipment.purchase_price_cents` (2,800,000¢) and `condition = 58`, `engineHours = 2000`, then calls `realisticResaleValueCents(...)`. The arithmetic is:
  - condition 58% of 2,800,000 = 1,624,000¢;
  - wear = min(0.6, 2000/5000) = 0.40; age = floor(2000/1000) = 2 years → aging = min(0.4, 2×0.05) = 0.10;
  - after wear/age = 1,624,000 × 0.50 = 812,000¢;
  - used-sale haircut 0.25 → **609,000¢**.
  - The buyer pays 1,470,000¢ and immediately carries 609,000¢ of machine NAV (`resaleValueCents`), an 861,000¢ (58.6%) instant write-down. New purchase carries 2,800,000¢.
- **Why it matters:** an agent comparing the two acquisition options sees the used listing at 52.5% of new but pays for an asset the score values at 21.75% of new; the used route is systematically punished far beyond the published condition/hours.
- **Fix:** price the used listing from the same engine basis (e.g. `sell_machine`-style `realisticResaleValueCents` on a condition-58/2000-h machine), or stamp `fullConditionValueCents` so the engine basis equals the chosen buy-in price. Keep the price/basis single-authority and written once.
- **Positive regression:** buying used yields `resaleValueCents` within the condition/hours band (no >30% immediate NAV cliff) and `saleQuoteCents === resaleValueCents`.
- **Negative regression:** the used price is never derived from a caller argument; a forged `priceCents` still echoes in `ignoredArgs` and does not move the debit.

### F-UT75-02 — Medium — The catalogue 30 kph rating governs attachment switch travel only; road/haul burn falls back to hourly burn

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/machinery.ts#travelSpeedKphFor` (line 852), `src/farmbench/engine/machinery.ts#checkMachineConfigure` (line 894), `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` (line 844), `src/farmbench/tools/registry-work-orders.ts` (implement speed selection at lines 686–700).
- **Observation:** `travelSpeedKphFor('utility_tractor_75', catalog)` returns 30 kph and is consumed by `configure_machine` for `switchKm` (0.5 h attach swap → 15 km; the published `SWITCH_TRAVEL_KMH = 8` is only the fallback). But field work is implement-governed (implement `working_speed_kph` or a 6 kph default), and `roadHaulBurnL` returns null for the tractor because `fuel_l_per_km` is `null` in the catalogue, so `transport_machine`/`haul` orders fall back to `machineFuelBurnL` at 7 L/h rather than a distance-based road rate. The 30 kph rating therefore never drives a transport/field time or a road fuel debit.
- **Why it matters:** an agent cannot use the published 30 kph/road-haul figure to reason about move time or fuel; the catalogue's travel rating is effectively cosmetic outside switch distance.
- **Fix:** either publish `fuel_l_per_km` for the tractor or compute road travel hours from `working_speed_kph` in the work-order plan and use that for `transport_machine`; document the field-work implement-governed rule where the 30 kph value is exposed in `get_machinery_status` / the catalogue.
- **Positive regression:** a `transport_machine` order bound to the tractor uses distance and the catalogue travel speed for hours/fuel (no silent 7 L/h fallback).
- **Negative regression:** an unknown equipment id falls back to `FALLBACK_TRAVEL_SPEED_KMH` (8), never an invented speed.

### F-UT75-03 — Low — `lay_up_machine` schema advertises two arguments its handler never reads

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (line 1529) `inputSchema` declares `daysUntilFreeze` and `fuelLitres`; the handler reads only `machineId`/`machine_id`, `structureId`/`structure_id`, `dry_run`. Neither key is in `src/farmbench/tools/input-schema-fallbacks.ts` (`COMMON_TOOL_ARG_KEYS`, `TOOL_ARG_KEYS_BY_NAME`, `AUDITED_TOOL_ARG_KEYS`) or `ECHOED_SOURCE_ARG_KEYS`.
- **Why it matters:** the ignored-argument policy (`unsupportedToolArgs`, `ignoredArgPolicyViolations`) classifies those two declared keys as unclassified; a caller sending them is refused, and the policy report violates its own "every declared argument is classified" contract.
- **Fix:** remove `daysUntilFreeze` and `fuelLitres` from the hand-written `lay_up_machine` schema, or mark them `echoed` with the handler returning them in `ignoredArgs`; add the chosen disposition to `AUDITED_TOOL_ARG_KEYS`.
- **Positive regression:** `ignoredArgPolicyViolations(ignoredArgPolicyReport(TOOL_REGISTRY))` stays empty.
- **Negative regression:** an unknown property on `lay_up_machine` is still rejected with `VALIDATION_ERROR` / `unsupportedArgs` (not silently accepted).

### F-UT75-04 — Low — Legacy auction age constants are exported but no longer price the hammer

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04), `#AUCTION_MIN_AGE_FACTOR` (0.4), `#AUCTION_HOURS_SCALE` (4000), versus `#auctionRealisedGrossCents` (line 2058) and `#appraisalResaleCents`.
- **Observation:** the live hammer now uses `appraisalResaleCents` (wear = min(0.6, hours/5000); aging = min(0.4, ageYears × 0.05)) and is capped at the persisted NAV mark × 1.1. The old 4%/yr-to-0.4 curve is documented in the module comment as removed from the hammer but remains exported under its old names, and the audit prompt still quotes the 4%/0.4 figure.
- **Why it matters:** stale published constants invite agents/readers to model a different depreciation curve than the engine charges.
- **Fix:** rename or remove the legacy exports (or mark them `@deprecated` and document that only `appraisalResaleCents` prices the hammer), and update `lat.md/machinery-labor.md#Acquisition and auctions` / the prompt to the live 5%/yr 0.4-floor `appraisalResaleCents` basis.
- **Positive regression:** a 10-year-old machine's auction basis reflects the 5%/yr curve to its 0.4 floor, not 4%/yr.
- **Negative regression:** no legacy constant participates in any live settlement path (grep of live callers is empty).

### F-UT75-05 — Low — Yard fuel delivery floors the quoted per-litre price at 120¢

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` (`Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)`), called from `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (line 774) with `dieselQuoteCentsPerL` (line 1499 of `machinery.ts`).
- **Observation:** `dieselQuoteCentsPerL` applies catalog base + supply shock + macro coupling and can return a value below 120¢ under a negative macro move. The pump path charges `dieselCentsPerL + 20¢`, but the yard-delivery helper clamps the base up to 120¢, so the yard delivery disagrees with the quote the agent was shown and with the pump path.
- **Why it matters:** an agent's expected delivered price can be wrong when macro moves push diesel below the catalogue base; the published quote and the settlement disagree.
- **Fix:** use the quoted `dieselCentsPerL` directly (guard only at ≥0 or ≥1¢) so the delivery and pump paths share one price authority.
- **Positive regression:** a 100¢ diesel quote delivers at 115¢/L plus the bulk tier.
- **Negative regression:** a malformed negative quote still throws/refuses rather than minting a negative debit.

### F-UT75-06 — Low — Yard repair skill gate is bypassed on owner-only farms (and netNav report omits parts)

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` (line 57), yard branch with no worker record ("owner stays exempt from skill floors"); `netNavCents: repairNetNavCents(machine, conditionGainApplied, costCents)` where `costCents = quote.labourCents` (line ~360–430).
- **Observation (two parts):**
  1. The prompt requires a yard repair to need "a spare-parts lot plus a worker of skill ≥0.5 for 4 crew-hours". With `vendor: 'yard'` and no worker record, the handler permits the owner (fatigue-only gate), so an owner-only farm gets the half-price yard path with no skill floor. This may be intentional design, but it contradicts the stated gate.
  2. For a yard repair the top-level `netNavCents` is computed from `costCents` (labour only), while the true NAV hit also includes `quote.partsCents` drawn from inventory (the nested `repairQuote.netNavCents` does use `totalCents`). The two published NAV figures disagree.
- **Fix:** require an employed, skill ≥0.5 worker for the yard path (or document the owner exemption in the tool contract and prompt), and report `netNavCents` from `quote.totalCents` consistently.
- **Positive regression:** owner-only yard repair refuses with a named code, and a skilled worker succeeds; the reported `netNavCents` equals `repairValueGain − (parts + labour)`.
- **Negative regression:** a worker with skill <0.5 still gets `INSUFFICIENT_SKILL`; no parts lot still yields `PARTS_UNAVAILABLE`.

### F-UT75-07 — Low — Repair ledger reports `publishedQuoteCents`/`costCents` on the same call where `repairQuote` is the authority but the top-level `netNavCents` is not

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` response data (`costCents`, `chargedQuoteCents`, `publishedQuoteCents`, `repairQuote`, `netNavCents`).
- **Observation:** this is the same reconciliation seam as F-UT75-06 part 2. It is recorded separately because a client/agent reading the top-level fields (without drilling into `repairQuote`) would see a `netNavCents` that does not reconcile to the ledger debit for yard repairs. The `repairQuote` object (`partsCents + labourCents = repairs debit`) is correct and single-authority.
- **Fix:** compute the top-level `netNavCents` from `repairQuote.totalCents`, and make `chargedQuoteCents`/`costCents` name the true repairs debit (labour for dealer, labour+parts for yard) so both fields reconcile.
- **Positive regression:** `netNavCents` equals the change in NAV after the call for dealer and yard repairs.
- **Negative regression:** a dealer repair (no parts) keeps the same numbers.

## Scorecard of the items the prompt note flagged as resolved

| Note item | Current source check |
|---|---|
| COMMON-06 `recommendationId` in closed `buy_machine` schema | Confirmed: `dealer` handler key table (`src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`) admits `recommendationId`; alias normalized. |
| COMMON-08 lay-up silent Night no-op | Confirmed: `lay_up_machine` tool (`machinery-logistics.ts#layUpToolEntry`) returns `NO_COVERED_STORAGE`/`SHED_FAILED` and posts one 8,500¢ ledger line; Night pass also auto-lays-up. |
| Invariants only at effect/tick boundaries | Confirmed: `src/farmbench/runner/dispatcher.ts#invokeToolCore` calls `assertStateInvariants(nextState)` on every changed post-invoke state. |
| F-EQ-02 odometer only in realism ruleset | Confirmed: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs on every phase, unconditional. |
| Caller price / double NAV / unwired lay-up / missing auction fee | Confirmed: `sell_machine`/`list`/`settle` ignore caller prices (`ignoredArgs`), auction fee is engine-derived, lay-up is wired. |
| UT-03 annual cold-exposure cap | Prompt note said "open Medium"; current source has `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` applied in `applyMachineColdExposure` (line ~2792). **Resolved in current source** — do not re-report. |
| UT-02 cold-wear constant | Confirmed `COLD_WEAR_MULTIPLIER = 4` exported; warm `0.5` in `createMachinerySystem`. |
| UT-01 used NAV basis | **Still open** — see F-UT75-01. |
| F-EQ-03 / UT-04 30 kph only governs switch travel | **Still open** — see F-UT75-02. |

## Implementation status (2026-01-02)

All seven findings were re-checked against the live tree and closed. Where the current
source already carried the fix, a targeted regression test was added/updated and run.
Every claim below is backed by a test run that exited 0.

| Finding | Status | Files changed | Test evidence |
|---|---|---|---|
| F-UT75-01 | IMPLEMENTED (already in tree) | `tests/unit/entity-readiness/equipment-utility-tractor-75.test.ts` (updated stale UT75-010 thresholds) | Used tractor mints `resaleValueCents = 1,102,500` (75% of 1,470,000) and equals `machineSaleQuoteCents`; new tractor 2,100,000. `bun test tests/unit/entity-readiness/equipment-utility-tractor-75.test.ts` → 35 pass / 0 fail. |
| F-UT75-02 | IMPLEMENTED | `src/farmbench/engine/machinery-system.ts` (`roadHaulBurnL` derives a per-km rate from `fuel_l_per_hour / working_speed_kph` when `fuel_l_per_km` is null; `MachineryEquipmentView` exposes `working_speed_kph`) | A 6 km `transport_machine` leg now burns distance-based (not the 7 L/h field fallback); burn scales linearly with charged road km. Same test file → 35 pass / 0 fail. |
| F-UT75-03 | IMPLEMENTED (already in tree) | `tests/.../equipment-utility-tractor-75.test.ts` (new F-UT75-03 tests) | `lay_up_machine` schema no longer declares `daysUntilFreeze`/`fuelLitres`; `unclassifiedArgs` is empty. Same test file → 35 pass / 0 fail. |
| F-UT75-04 | IMPLEMENTED (already in tree) | `tests/.../equipment-utility-tractor-75.test.ts` (new F-UT75-04 tests) | 5%/yr curve to 0.4 floor (`appraisalAgePct(10) === 0.4`, 10-year resale 1,260,000); legacy `AUCTION_*` constants absent. Same test file → 35 pass / 0 fail. |
| F-UT75-05 | IMPLEMENTED (already in tree) | `tests/.../equipment-utility-tractor-75.test.ts` (new F-UT75-05 tests) | 100¢ quote delivers at 115¢/L (`fuelDeliveryCostCents(100,100) === 11500`); negative quote throws `RangeError`. Same test file → 35 pass / 0 fail. |
| F-UT75-06 | IMPLEMENTED | `src/farmbench/tools/registry/machinery-repair.ts` (documented owner-only exemption in the `repair_machine` contract) | Skill <0.5 → `INSUFFICIENT_SKILL`; no spare-parts lot → `PARTS_UNAVAILABLE`; skilled hand succeeds; owner-only path documented and fatigue-gated. Same test file → 35 pass / 0 fail. |
| F-UT75-07 | IMPLEMENTED | `src/farmbench/tools/registry/machinery-repair.ts` (added `totalCostCents`, corrected `quoteNote`; top-level `netNavCents` reads `repairQuote.netNavCents`) | Dealer and yard repairs: `netNavCents === valueGainCents − totalCostCents`; `totalCostCents === partsCents + labourCents`. Same test file → 35 pass / 0 fail. |

### Exact commands

- `bun test tests/unit/entity-readiness/equipment-utility-tractor-75.test.ts` → **pass** (35 pass, 0 fail).
- `bun test tests/unit/entity-readiness/equipment-second-grain-truck.test.ts tests/unit/engine/enh-repair-quote-authority.test.ts` → **pass** (30 pass, 0 fail) — regression guard for the shared road-haul burn and repair-quote seams.

### Residual (not this entity)

- `ignoredArgPolicyViolations(ignoredArgPolicyReport(TOOL_REGISTRY))` is still non-empty globally (34 rows from unrelated tools such as `get_financial_report`, `get_commit_integrity`, `get_malting_n_guidance`). `lay_up_machine` itself is clean, so F-UT75-03 is closed; the unrelated backlog is out of scope for this report.
