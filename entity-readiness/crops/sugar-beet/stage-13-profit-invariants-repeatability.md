# Stage 13 — Profit, invariants and repeatability

**Stage verdict: Partially functional (technical); Not verifiable (economic).** The
 invariants and tick/year persistence are real and a second season is representable,
 but no sugar-beet-only fixed-seed 365-day result establishes crop profitability, and
 no runtime probe was authorized.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| 365-day / 1460-tick horizon | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`; `runTick` `src/farmbench/engine/tick.ts#runTick` | source-verified | Repeatable |
| Cost stack reachable | seed `seed-populations.ts`, N `fertilizer.ts`, lime `soil.ts#applyLime`, weed/spray `application-constraints.ts`, fuel `machinery.ts`, freight `elevator.ts`, insurance `insurance-engine.ts`, custom hire `contractor-capacity.ts` | source-verified | Executed |
| Graded sale → receivables → NAV | `market-sale-paths.ts#settledLotPriceCents`; ledger `src/farmbench/engine/ledger.ts#postLedgerEntry`; `scoring.ts#scoreFarmRun/#computeNav` | source-verified | Settled |
| Invariants across tick/year | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` on tick + persisted read (`code-quality-improvements.md`); `stateHash` recompute `facade.ts#stateHash` | source-verified | Settled |
| 3-year rotation durable | `crop-quality.ts#ROTATION_INTERVAL_YEARS:527` (sugar_beet 3); `withFieldHistory` on harvest; second-season path present | source-verified | Repeatable |
| Guard paths fail safely | final-planting 0.7 (`crop-completion.ts:507-514`), frost override (`registry-work-order-harvest.ts:255-268`), overlong clamp grade loss (`crop-quality.ts:499`) | source-verified | Recoverable |
| Crop-specific profit evidence | **absent** — published `docs/reference/scripted-year-baseline.json` is whole-farm; profitable only on seed 3; seeds 1–2 −2,103,118 / −2,968,792 cents (README.md:3-5) | committed-artifact | Economic (fails) |
| No runtime probe | dispatcher probe not authorized; no `bun test`, no live provider | method boundary | Not verifiable |

## Full trace

- **Public tool / action + schema**: full season uses `plant_field`, `fertilise_field`, `manage_water_ops`, `spray`, `harvest_field`, `store_root_crop`, `sell_spot`, `build_root_storage`, `buy_machine` (lifter), `file_crop_plan`; clock tools `end_phase`/`advance_one_day`/sleep.
- **Registration / availability predicate**: all registered once in domain files; `TOOL_REGISTRY`/`availableToolsForState` gate by phase and domain.
- **Handler / engine mutation / scheduler**: traced in stages 1–12; `runTick` canonical order (`tick.ts#CANONICAL_SYSTEM_ORDER`) commits snapshots each tick.
- **Night caller**: finance composer `src/farmbench/engine/finance-system.ts#createFinanceSystem` (fixed hash order); stored-crop decay in agronomy night pass.
- **Persisted state + invariants**: `assertStateInvariants` on tick + read; `snapshot()` identity cache (`facade.ts#snapshot`); `writeSnapshotImpl` dedup `(run_id,tick,state_hash)` per `remediation-state.md`.
- **Observation / alert**: `buildObservation` + prompt pipeline; opportunities/deadlines with enabling tools.
- **Ledger / NAV settlement**: double-entry posting; `scoreFarmRun` dual bases; bankruptcy terminal check `scoring.ts#bankruptcyReason`.
- **Evidence class**: technical items source-verified; profit figures committed-artifact; no runtime-probed claim.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass |  |
| Executed | Pass |  |
| Effective | Pass (tech) | Grade/value factor/frost/plow penalties move state. |
| Observable/recoverable | Partial | SB-01/SB-11 visibility gaps. |
| Settled/durable | Pass | Invariants + snapshots survive tick/year boundary (SV). |
| Repeatable/economical | **Not verifiable (economic)** | No crop-only fixed-seed result; no runtime probe (SB-10). |

Findings: **SB-10** (primary), **SB-01**, **SB-11** as upstream contributors.
