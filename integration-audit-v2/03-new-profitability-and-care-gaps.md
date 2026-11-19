# 03 — New year-profitability and animal-care gaps (P-10…P-13)

These extend v1's `04` with profitability-relevant gaps v1 did not name. Scope stays on agentic operations; home life and succession transfer remain out of scope.

## P-10 — Perennial blocks cannot pay back inside a 365-day scored year (Medium)

**Evidence.** `engine/perennial-blocks.ts:24,38,52,66` set `bearingAgeYears` to 4/3/3/5 for apple/grape/peach/cherry; `:349` ramps the quality factor as `0.25 + age/(bearingAgeYears*1.5)`. `[[crops#Crops and soil#Orchard and perennial husbandry]]` documents establishment, pruning, thinning, and yield records as paid annual actions. The benchmark horizon is one crop year (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `season/manager.ts#SEASON_HORIZON_DAYS`).

**Impact.** An agent that establishes a block spends capital plus annual care for a `perennialBlockFactor` well below 1 and zero bearing yield inside the scored year. The tools are honest individually, but nothing tells the agent that orchards are multi-year NAV plays that lose a 1-year profit race. A profit-maximizing model that discovers `establish_perennial_block` is walking into a trap.

**Fix.** Add a horizon warning to `get_perennial_status` (years-to-bearing vs years-remaining) and to the P-05 opportunity view: flag enterprises whose payback exceeds the attempt horizon. Alternatively, seed opening scenarios with bearing-age blocks so the choice is "maintain vs remove" instead of "plant at a loss".

**Lat.md refs:** `[[crops#Crops and soil#Orchard and perennial husbandry]]`, `[[scoring#Scoring and benchmark#NAV and outcomes]]`, `[[season-workflows#Season workflows#Planning]]`.

## P-11 — Zone-crop profit path is incomplete under realism_v1 (Medium)

**Evidence.** F-11: `advanceAllZones`/`advanceZoneTick` uncalled, so zone stands never develop; `plantZone`/`harvestZone`/`replantZone` wired via `engine/crop-zone-commit.ts`. Zone tooling exists (`registry-work-order-zones.ts`, `set_variable_irrigation`, `apply_imagery_prescription`, VRI/fertigation in `[[land-water#Land, leases, and water#Farm utilities]]`), and zone NAV/observation slices exist (`realism/zone-nav.ts`, `realism/zone-observation.ts`).

**Impact.** The realism ruleset charges the agent zone-management complexity (and `standard` vs `realism_v1` leaderboards are separate per `[[architecture#Rulesets and comparability]]`) without a functioning zone yield engine. An agent cannot profit *from* precision on the ruleset built for it.

**Fix.** Same fix as F-11, plus a realism-only profitability test: zoned field with differential nitrogen must out-yield the uniform control net of input cost.

**Lat.md refs:** `[[spatial-realism#Spatial realism#Field zones]]`, `[[precision-agronomy#Precision agronomy#Variable rate]]`, `[[architecture#Architecture#Rulesets and comparability]]`.

## P-12 — Illness-driven labor loss is invisible to planning (Medium)

**Evidence.** F-12: the illness seam never ticks or resolves. Meanwhile `isOwnerUnavailable` gates scheduling and activation (`engine/scheduler/index.ts:146`; `registry-work-order-activation.ts:139`), urgency premiums apply when the owner is unavailable (`tools/registry/labor.ts:211`), and `[[community-welfare#Community and welfare#Owner work capacity]]` documents deterministic immobile-then-convalescent recovery with `recoveryDaysRemaining` and `blockedCapabilities` surfaced via `get_owner_status`.

**Impact.** The injury half of owner absence works; the illness half does not exist. Workforce planning (hire cover vs absorb delay) is evaluated against half the absence risk the docs describe.

**Fix.** Wire illness as in F-12, and include both injury and illness absence in the P-06 cash/payable projection (cover premiums are cash outflows).

**Lat.md refs:** `[[community-welfare#Community and welfare#Owner work capacity]]`, `[[finance#Finance and capital#Obligations, tax, and bankruptcy]]`, `[[scheduler#Work scheduling#Scheduling loop]]`.

## P-13 — Animal-care readouts exist but most have no agent lever (Low)

**Evidence.** `[[community-welfare#Community and welfare#Animal care]]` documents `care.ts#daysSinceFed`, `daysSinceWater`, `daysSinceInspection`, `herdIsNeglected`, `careDutyCoverage` — all five sit in the unused-exports baseline (v1 C-01, re-verified). The live care path writes ledgers (`predation.ts:13`, `workforce.ts:16`, `livestock-tick.ts:8` import care; `herdIsNeglected` feeds welfare scoring per docs) but no tool surfaces per-herd "days since fed/watered/bedded/vet" or a neglect flag; `get_herd_status` was wired as a former placeholder (`tools/registry/foundation.ts:397-406`) without these fields.

**Impact.** Crop-side agents get `soilTrafficabilityReason`, work windows, and scouting truth; livestock agents get no equivalent "what needs doing" readout. An agent cannot prioritize chores it cannot see, which matters because `herd-work.ts`, `species-husbandry.ts`, and `predation.ts` all add due-work alerts only for their own seams.

**Fix.** Add the five care readouts to `get_herd_status` output (detail=herd level, no hidden truth leaked — these are ledger ages, not hidden draws) and to the P-05 opportunity view as "due care" items with prerequisite tool names.

**Lat.md refs:** `[[community-welfare#Community and welfare#Animal care]]`, `[[livestock#Livestock and apiary#Herds]]`, `[[tool-plumbing#Tool plumbing#System tool groups]]`.
