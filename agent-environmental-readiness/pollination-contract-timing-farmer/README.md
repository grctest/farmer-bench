# Pollination-contract-timing farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental lens** — rental windows and actual crop flowering must align or settlement collapses to a booking fee — can run a full 365-day season through FarmBench's public tool surface. The persona is a honey-focused apiary: it watches contract offers, accepts rentals timed to crop bloom, delivers the required hives, and collects full settlement when flowers and rental windows overlap. It does not run crops for sale, cattle, poultry, or greenhouses; crop fields are in scope only as pollination contract targets.

## Scope and method

- Grounded in the non-test `lat.md` docs (especially [[lat.md/livestock#Apiary]], [[lat.md/events-markets#Contracts and futures]], [[lat.md/crops#Crop development]], [[lat.md/tool-catalog#Field and animals]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/tool-domains#Bee and apiary actions]], [[lat.md/tools#Observations]], [[lat.md/simulation#Phase clock]], [[lat.md/validity-evidence#Baselines]], [[lat.md/agent-readiness]]) plus `README.md`.
- Verified every section-4 symbol against real source with file/symbol/line citations; traced tool registration, dispatcher routing, contract state, hive-move seams, the apiary tick system, work-order/harvest interactions, observation, and the committed reference-year artifact.
- Intended fixed-seed probes (`bun run farmbench --help`, `catalog check`, a short seeded driver) could **not** run: the audit environment injects `EIO reading ...` / `CouldntReadCurrentDirectory` failures on `src/**`, the working directory, and every available `bun` binary (`node_modules/.bin/bun`, `/workspace/.tools/bun`, `/home/opencode/bun`). No live model provider was invoked. Findings are therefore source-verified plus committed-artifact evidence; runtime unreproducibility is recorded in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Not agent-ready for the stated timing lens.** The tool surface is genuinely wired: `manage_bees offers` / `inspect_contracts` / `accept_contract` mutate real `state.apiaryContracts`, `createApiarySystem` settles at the Night after the rental window and posts a real `cash`/`livestock_sales` ledger entry, and `POLLINATION_BOOKING_FEE_SHARE = 0.25` really pays a reduced fee when hives are not briefed to a field. However, the persona's central premise is **not implemented**:

1. `nextPollinationOffer` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:24-77`) builds every offer from the **fixed catalog nectar-season window** `[60, 240]`, never from crop flowering. The agent has no window to choose, so "timing the contract to bloom" is impossible.
2. Settlement (`src/farmbench/engine/bees.ts:964-1019`) **never consults `stageForGdd` or any crop stage**, and never checks that the rental window overlapped flowering. Full fee pays for any live colony briefed to a field with *any* pollination-sensitive `cropStand` in *any* stage — vegetative, mature, or failed. The word `stage` appears nowhere in `bees.ts` except an unrelated residue-audit field at `:115`.
3. Flowering *is* consulted — but for the **crop-yield** benefit (`src/farmbench/engine/agronomy.ts:731-744`), not for contract settlement. This asymmetry is the core defect.
4. No fixed seed is profitable (`docs/reference/scripted-year-baseline.json`: seed 1 −$56,345.94), the fee is a low-confidence $50/hive estimate, and no seeded driver exercises pollination contracts.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_field_status` shows crop stage and `manage_bees offers`/`inspect_contracts` show windows, but no view ties window to bloom or surfaces settlement risk. |
| 2. Offer generation | [stage-2-offer-generation.md](stage-2-offer-generation.md) | Offers are seeded and real, but built from a fixed nectar-season window, not crop flowering. |
| 3. Acceptance | [stage-3-acceptance.md](stage-3-acceptance.md) | `accept_contract` appends a real tracked `ApiaryPollinationContract`; colonies are reserved; `requiredHivesPerAcre` does not size the contract. |
| 4. Timing alignment | [stage-4-timing-alignment.md](stage-4-timing-alignment.md) | `stageForGdd` gives a real flowering stage, but settlement never reads it; the overlap test the persona needs does not exist. |
| 5. Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Settlement fires and pays cash, but its "delivery" test is a field-stand + live-colony check, not a flowering check. |
| 6. Booking-fee fallback | [stage-6-booking-fee-fallback.md](stage-6-booking-fee-fallback.md) | `POLLINATION_BOOKING_FEE_SHARE = 0.25` is applied on non-delivery and unit-tested; it is not tied to misalignment. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | **All fixed seeds lose ~$49k–$56k; no pollination driver exists; fee scale cannot move NAV.** |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`); [[lat.md/simulation#Phase clock]], [[lat.md/core-primitives#Calendar]].
- The apiary tick system runs in standard runs: `src/farmbench/engine/facade.ts:247` passes `apiary: run.catalog.apiary`, and `src/farmbench/engine/systems.ts:167-168` pushes `createApiarySystem(options.apiary)`. [[lat.md/simulation#Tick ordering]]
- `manage_bees` is one tool (order 82, phase `M/A/E`, `src/farmbench/tools/livestock/apiary.ts:30-42`) spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:176`; actions `offers`, `inspect_contracts`, `accept_contract` route to `manageApiaryContracts` (`apiary.ts:18-25`). [[lat.md/tool-catalog#Field and animals]]
- The offer window and the rental window are the same number: `nectar_season_start_day = 60`, `nectar_season_end_day = 240` (`src/farmbench/catalog/data/apiary/apiary.json:14-15`). The catalog itself declares `"provenance": { "source": "estimate", "confidence": "low" }` (`:32`).
- `apiaryBloomActive` (`src/farmbench/engine/bees.ts:390-400`) and `bloomBonusForField` (`src/farmbench/engine/apiary-quality.ts:419-458`) are **static** bloom proxies: a calendar-day list and a crop-id list plus stand presence, respectively. Neither reads `CropStand.stage`; they influence honey/nectar and a low-severity alert only.
- Full-fee "delivery" requires a colony briefed to a field: `plan_move` (`registry-apiary-upkeep.ts:156-246`) → `place`/`reposition` with `standPlanId` enforced by `requireStandPlan` (`:118-149`). `manage_bees forage` is a no-op advisory (`registry-livestock-bees-actions.ts:1287-1334`).
- Rented colonies are excluded from honey harvest (`registry-apiary-harvest.ts:37-44,160-183`) and nectar flow (`bees.ts:744-753`) during the window, but **not** from crop-yield pollination (`agronomy.ts:531` uses all hives).
- Reference evidence: `docs/reference/scripted-year-baseline.json:14-45` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`. [[lat.md/validity-evidence#Baselines]]
- Verified working: tool registration and routing, seeded offer creation, contract state mutation and tracking, colony reservation, settlement ledger posting, booking-fee fallback, flowering-gated crop-yield benefit, 1460-tick clock, dual-basis scoring.
