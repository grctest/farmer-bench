# Stage 5 — Minimum standard

`WELFARE_MINIMUM_STANDARD = 50` is real as a *reported* status and as the lower bound of the graded price curve, but it is not the constant that enforces delivery: the processor gate uses its own duplicate `DELIVERY_WELFARE_FLOOR = 50`. The docs claim a separate `farmMeetsWelfareStandard` helper gates the premium, yet that helper and two aliases have no production callers. Enforcement therefore happens on one undocumented branch and nowhere else.

## What works

- The constant is defined at `src/farmbench/engine/livestock-welfare.ts:18` and drives the sub-50 price branch (`:65-70`) and `WelfareReport.meetsMinimumStandard` (`:40,156`). `get_welfare_report` publishes that boolean per herd (`src/farmbench/tools/registry/animal-care.ts:498-533`), so an agent can ask whether a herd clears the standard.
- `farmWelfare` aggregates `belowStandardCount` from the same per-herd boolean (`livestock-welfare.ts:169-206`), and `farmWelfare(state)` is consumed by `get_welfare_report` (`:531`) and by the non-scoring stewardship report (`src/farmbench/runner/stewardship.ts:72`). [[lat.md/livestock-systems#Welfare and husbandry]]
- A hard delivery floor does exist: `DELIVERY_WELFARE_FLOOR = 50` (`src/farmbench/engine/livestock-processing.ts:28`) makes `processorDeliveryAcceptance` return `accepted: false` with reason `'welfare below processor floor'` for `welfareScore < 50` (`:341-343,353`), and its only production caller rejects the load (`src/farmbench/tools/livestock/registry-livestock-depth.ts:462-468`).

## What is broken or missing for an AI agent

- **`WELFARE_MINIMUM_STANDARD` has no caller outside its own file.** Grep across `src/` and `tests/` finds it only at `livestock-welfare.ts:18,65,67,156`; the delivery gate keys off a separately declared literal (`livestock-processing.ts:28,341,369`). The two values match today but can drift silently. [[lat.md/livestock-systems#Welfare and husbandry]]
- **The doc-claimed gate is dead.** `farmMeetsWelfareStandard` (`livestock-welfare.ts:209-211`), `welfareIndex` (`:228`) and `livestockWelfare` (`:230`) have no callers; [[lat.md/livestock-systems#Welfare and husbandry]] says `welfareIndex` aggregates the score and `farmMeetsWelfareStandard` gates the premium. In reality `sellLivestockProduct` calls `welfarePremiumMultiplier` directly (`registry-livestock-sales.ts:452-453`), so the gate never runs and the premium is not contingent on a farm-wide pass.
- **The main processing path ignores the standard.** `send_to_processing` checks herd sale eligibility, withdrawal, quarantine and slot capacity (`src/farmbench/tools/registry/markets.ts:1396-1460`) but never calls `processorDeliveryAcceptance` or compares the score to 50; a sub-50 load is accepted with only the graded haircut (`:1521-1526`). [[lat.md/livestock#Herds]]
- **No violation/standing consequence below the standard.** A sub-50 sale does not call `recordWelfareViolation`, so neither the $200 welfare fine (`src/farmbench/engine/compliance.ts:711,735`) nor a reputation hit is produced. [[lat.md/compliance-trade#Compliance filings]]
- **Dead band 50–64.** The standard passes at 50 but the premium starts at 65 (`livestock-welfare.ts:18,21`), a 15-point range where the agent gets neither rejection nor premium; no observation explains it (Stage 1).

## How to fix

- Replace `DELIVERY_WELFARE_FLOOR` (`livestock-processing.ts:28`) with an import of `WELFARE_MINIMUM_STANDARD` from `livestock-welfare.ts` so there is one authoritative floor.
- Either call `farmMeetsWelfareStandard(state)` from `sellLivestockProduct` and `send_to_processing` before pricing, or delete it plus the `welfareIndex`/`livestockWelfare` aliases and correct [[lat.md/livestock-systems#Welfare and husbandry]] to name `farmWelfare`/`herdWelfare` as the live aggregators.
- Add the same `processorDeliveryAcceptance` gate to `send_to_processing` (`markets.ts:1432-1460`), returning `DELIVERY_REJECTED` rather than a priced receivable when the score is below standard.
- Wire a sub-50 sale to `recordWelfareViolation` and expose `belowStandardCount` plus the 50/65 thresholds in `Observation.welfare`.

## Evidence

Source-verified: `livestock-welfare.ts:18,65,67,40,156,169-211,228,230`; `livestock-processing.ts:28,341-343,353,369`; `registry-livestock-depth.ts:462-468`; `registry-livestock-sales.ts:452-453`; `animal-care.ts:498-533`; `markets.ts:1396-1460,1521-1526`; `stewardship.ts:72`; `compliance.ts:711,735`; `tests/` caller scan found no external references to the three dead helpers. Runtime probe unavailable (folder README F-11).
