# Wool-fish-carcass-grading farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales lens** — animal-product lot grades and dressing yields set realized cash — can run a full 365-day season through FarmBench's public tool surface. The persona builds sheep, fish and feedlot enterprises, grades lots, and checks that grade and yield change the money it receives; it does not audit dairy, honey or crop sales. Grade-to-cash transmission is the whole edge.

## Scope and method

- Grounded in the non-test `lat.md` docs, especially [[lat.md/livestock]], [[lat.md/enterprise-economics]], [[lat.md/catalog-domains]], [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/marketing-channels]], [[lat.md/events-markets]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]], plus the root `README.md`. Excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**`, `deferred/**`.
- Every section-4 symbol was opened in current source and its callers traced across `src/` and `tests/`: `WOOL_CENTS_PER_LB`, `fishGrade`, `gradeMultiplier`, `GRADE_MULTIPLIERS`, `processorDeliveryAcceptance`, `buildObservation` and `input-schema-fallbacks.*`. Dispatcher registration, provider-schema expressibility, work-order binding, settlement into cash/receivables/NAV/buyer standing, and nightly systems were checked. No live model provider was invoked.
- A fixed-seed (`--seed 1`) runtime probe was attempted; the shared 9p mount injected `EIO reading .../src/farmbench/cli/commands/archive-run.ts` (and other CLI files) on every retry, so no probe result is claimed. Evidence is source-verified plus the committed `docs/reference/scripted-year-baseline.json`. Runtime unreproducibility is recorded as F-09 in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Partially ready.** The multiplier plumbing is now live — `lotQualityMultiplier` folds every saleable lot's grade into `sellLivestockProduct`, fish grade genuinely reaches cash, caller prices are rejected, and processor rejection posts real debits — but the persona's central edge is largely inert: wool and graded-carcass lots are still created with a hardcoded `grade: 'A'`, dressing yield is a fixed 0.62/0.74/0.72 literal with no per-lot state, and fish has no catalog product. There is therefore no seed-1 pair of lots with different wool/carcass grades or yields whose price gap can be observed.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Livestock/pond reads work; no lot grade, dressing yield or projected fish grade in core observation. |
| 2. Product existence | [stage-2-product-existence.md](stage-2-product-existence.md) | Wool/carcass products catalogued and saleable; fish is off-catalog with a dedicated sale tool. |
| 3. Wool price | [stage-3-wool-price.md](stage-3-wool-price.md) | `WOOL_CENTS_PER_LB` sets book value only; catalog price drives cash. |
| 4. Fish grade | [stage-4-fish-grade.md](stage-4-fish-grade.md) | `fishGrade` is live to cash; carve and care tools now carry `pondId`, but projected grade is unobservable. |
| 5. Grade multipliers | [stage-5-grade-multipliers.md](stage-5-grade-multipliers.md) | Tables unified and applied to all lot grades, but wool/carcass grades never vary. |
| 6. Processor acceptance | [stage-6-processor-acceptance.md](stage-6-processor-acceptance.md) | Rejection/dockage are real and weight bounds are now catalog-derived; transport payout remains caller-controlled. |
| 7. Dressing yield | [stage-7-dressing-yield.md](stage-7-dressing-yield.md) | Fixed constants only; no per-lot yield, so the required seed-1 price gap cannot exist. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash/receivables/NAV/standing paths are live, but no artifact attributes value to animal grades. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol fixes. |

## Cross-cutting facts

- `fishGrade` (`src/farmbench/engine/animal-enterprises.ts:198`) is consumed by `harvestFishPond` at `:557-560` through `FISH_GRADE_MULTIPLIER` (`:32-36`) into the lot's `valueCents`/`grade` (`:577-587`) and is paid by `sellFish` at `:705-724`. This is a real cash path, not an advisory helper.
- `shearWool` writes `grade: 'A'` unconditionally (`src/farmbench/engine/animal-enterprises.ts:183`); `process_livestock` writes `grade: 'A'` unconditionally (`src/farmbench/tools/registry/animal-care.ts:973`). No production code emits a non-`A` wool or `graded-carcass` grade.
- `GRADE_MULTIPLIERS` is now derived from `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:209-217`), and `gradeMultiplier` (`:220-224`) is applied to every saleable lot by `lotQualityMultiplier` in `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:323-346`, folded into cash at `:704-710`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `WOOL_CENTS_PER_LB = 113` (`animal-enterprises.ts:22`) is read only at `:165` to set `lot.valueCents`; cash comes from the catalog price in `sellLivestockProduct` (`registry-livestock-sales.ts:704-710`). [[lat.md/catalog-domains#Products, markets, and finance]]
- `send_to_processing` calls `processorDeliveryAcceptance` (`src/farmbench/tools/registry/markets.ts:1084-1111`) and now derives weight bands from the catalog (`:1087-1092`); caller `transport` still yields a flat 1.02/0.9 payout multiplier (`:1051-1072`). [[lat.md/livestock#Dairy and processing]]
- `input-schema-fallbacks.json` now advertises `pondId` for `manage_fish_pond`, `harvest_fish_pond` and `stock_fish_pond`; the generated provider schema nevertheless closes unknown keys (`src/farmbench/tools/registry.ts:240-253`). [[lat.md/tool-domains#Schema fallbacks]]
- `docs/reference/scripted-year-baseline.json` records seed 1 profit −470,673 cents (`profitable:false`) and seeds 2/3 +883,993 / +1,511,275; `harvestedCropLots:1`, no animal-grade lots. [[lat.md/validity-evidence#Baselines]]
- Four-phase/365-day clock (1460 ticks) is intact (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`); dual-basis scoring is unchanged. [[lat.md/simulation#Phase clock]]
