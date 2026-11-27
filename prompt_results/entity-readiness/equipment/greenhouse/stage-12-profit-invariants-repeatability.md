# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional (economics not verifiable).** A second cycle is source-supported: the climate seam, humidity, beneficial records, transplant batches and structure assets are persisted state validated every tick and across the year boundary; guard paths that exist fail safely. But the controller-fault and disable guard paths are absent, no fixed-seed run was authorized, and the cost stack is large enough that profitability cannot be asserted from source. One seed or the scripted reference cannot establish greenhouse profitability.

Evidence class: **source-verified** unless noted; published baseline figures are **committed-artifact**.

## Evidence matrix

| Claim / mechanism | Exact symbol | Evidence | Gate |
|---|---|---|---|
| 365-day / phase clock | `core/calendar.ts#DAYS_PER_CROP_YEAR = 365` (`:12`), `TICKS_PER_CROP_YEAR` (`:30`); `engine/clock.ts:92-93` | source-verified | Repeatable |
| Tick persistence + invariants | `engine/tick.ts#runTick` (`:80`) calls `assertStateInvariants` (`:103`); `facade.ts#endPhase` (`:270`, `:309`) | source-verified | Settled |
| Seam memory durable across nights/years | `field.greenhouseClimate` (`field-state.ts:47-57`) persisted; `scoutGreenhouse` uses year+day ordinal (`greenhouse-climate.ts:285-288`); `beneficials.ts:145-149` year-gated | source-verified | Repeatable |
| Disease IPM memory durable | `beneficialReleases` (`field-state.ts:56`), `field.beneficials` (`beneficials.ts:96-102`) | source-verified | Repeatable |
| Structure/transplant memory durable | `extendedSystems.protectedStructures` / `.transplants` validated (`invariants-extra.ts:137-163`) | source-verified | Repeatable |
| Energy cost stack | `CLIMATE_ENERGY_CENTS` (`greenhouse-climate.ts:16-20`), weather factor (`:170-185`), `PROTECTED_STRUCTURES.greenhouse.energyCentsPerNight = 900` (`protected-cultivation.ts:16-24`), scout 1,000c (`:25`), transplant cost/cell (`transplants.ts:15-48`) | source-verified | Economic (not verifiable) |
| Revenue channels | graded lots priced by `market-sale-paths.ts#settledLotPriceCents` (`:108`), `GRADE_DISCOUNTS` (`:22`); postharvest premium (`postharvest.ts:358-377`); structure resale (`structures.ts:45-56,106`) | source-verified | Economic (not verifiable) |
| Scoring includes structures + liabilities | `scoring.ts#scoreFarmRun` (`:813`), `structureNavBasisCents` (`:259`), condition write-down (`:315-318`) | source-verified | Settled |
| Ledger entries survive next tick | `postLedgerEntry` (`ledger.ts:132`), `readLedgerRows` verification (committed-artifact `remediation-state.md`) | source-verified + committed-artifact | Settled |
| Guard paths fail safely | rejection codes without mutation (`greenhouse-climate.ts:68,70,73,101-114,284-291,326`); no disable/fault guards (GH-01, GH-02) | source-verified | Repeatable (partial) |
| Published reference | seed-dependent scripted year; does not buy/own a greenhouse (`README.md`) | committed-artifact | Not evidence of greenhouse economics |

## Full trace

- **Public tool/action + exact schema:** full greenhouse tool surface (`manage_greenhouse` six actions, `build_protected_structure`, `raise_transplants`, `plant_transplants`, `repair_structure`, `sell_structure`, storage/sale tools) with generated closed fallback schemas (`registry.ts:243-256`, `input-schema-fallbacks.json`).
- **Registration / availability predicate:** `TOOL_REGISTRY` (`registry.ts:380`), one `manage_greenhouse` (`:118`, uniqueness `:432-441`), `availableToolsForState` (`:498`), phase gating (`registry-types.ts:118`), dispatcher invocation guards (`dispatcher.ts:937,1106,1156,1169`).
- **Handler:** `greenhouse.ts:48-157`, `crop-animal-expansion.ts:638-710`, `structures.ts:69-191`, `machinery-repair.ts:306-393`.
- **Engine mutation:** seam state (`greenhouse-climate.ts:62-125,210-335`), structures (`protected-cultivation.ts:144-249`), transplants (`transplants.ts:105-241`), ledger (`ledger.ts:132`).
- **Scheduler/Night caller:** `advanceGreenhouseNight` (`labor-system.ts:602`) and `advanceProtectedNight` (`automation.ts:560` via `scheduler/index.ts:1331`), both night-only with duplicate-posting guards (`greenhouse-climate.ts:256`, `automation.ts:551-560`).
- **Observation/alert:** `buildObservation` (`observe.ts:592`, `observe-views.ts:1412,2153,2396`), profit opportunities (`profit-opportunities.ts:85,413,577`), alerts (`greenhouse-climate.ts:338`, `transplants.ts:245`).
- **Ledger/NAV settlement:** energy/scout/beneficial/transplant/repair/sale postings via `postLedgerEntry` and `applyEffects`, cash re-derived by `accountBalanceCents` (`ledger.ts:194`); NAV via `scoreFarmRun` (`scoring.ts:813`) structures bucket (`:465`) and condition write-downs (`:315-318`).
- **Invariants:** `assertStateInvariants` (`invariants.ts:89`) calls `assertGreenhouseState` (`:138`) and protected-structure checks (`invariants-extra.ts:151-163`); run at every tick (`tick.ts:103`) and phase boundary (`facade.ts:309`).

## Seven gates

Exposed **pass**. Reachable **pass**. Executed **pass**. Effective **partial** (GH-04, GH-05). Observable **partial** (GH-06). Settled **partial** (GH-01 disposal seam leak). Repeatable **partial** (GH-02, GH-08); **economic Not verifiable**.

## Reconciliation (source-only, not a run)

Debits reachable in a seed-1 365-day season: greenhouse structure capital `protectedStructureCostCents = coveredAcres × 6,000,000 = 6,000,000c` (`protected-cultivation.ts:19,107-115`); base structure energy 900c/night (`:22`, `advanceProtectedNight :224-249`); climate energy `vent 400 / heat 2,400 / closed 800` per night × weather factor up to 2 (`greenhouse-climate.ts:16-20,170-185,241-249`); scout 1,000c each (`:25`); beneficial releases `field.acres × costCentsPerAcre` (`beneficials.ts:89-92`); transplant cells × 8–15c (`transplants.ts:15-48`). Credits: graded produce lots priced from settled value (`market-sale-paths.ts:108`) and postharvest premium (`postharvest.ts:358-377`), plus structure resale net of 3 % commission (`structures.ts:45-56,106`; `machinery.ts:1300`). A second cycle retains humidity, beneficial and structure state (`field-state.ts:47-57`, `beneficials.ts:96-102`, `invariants-extra.ts:151-163`). This reconciliation proves the loops are wired; it does **not** prove a positive margin on any seed. No fixed-seed dispatcher run was authorized, so economic viability is **Not verifiable** and is reported separately from technical support.

Top findings: **GH-01 (Critical)**, **GH-02 (High)**, **GH-05 (Medium)**, **GH-08 (Medium)**, **GH-09 (Medium)**.
