# Value-added goods farmer — agentic readiness audit (v2)

This folder audits whether an agent playing one narrow sales lens — run a processing line, list a finished cheese/butter/canned/cured lot, sell it in date at the published price, and have an out-of-date lot rejected — can complete the loop through FarmBench's public tool surface. The persona never sells raw grain or livestock; the only question is whether finished-good price, settlement and spoilage rejection are exposed, reachable and real.

## Scope and method

- Grounded in `README.md` and non-test topic docs, especially [[lat.md/marketing-channels]], [[lat.md/crops]], [[lat.md/compliance-trade#Food safety]], [[lat.md/crop-operations#Value-added processing]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]], [[lat.md/validity]] and [[lat.md/validity-evidence]].
- Traced every section-4 symbol in source and all its callers across `src/` and `tests/`: `PROCESSING_LINES`, `finishedGoodPriceCentsPerKg`, `sellFinishedGoodLot`, `EXPIRED_PRODUCT`, `buildObservation`, the schema fallbacks and the night spoilage pass. Distinguished the private settlement helper from the invokable tools.
- One fixed-seed (`--seed 1`) CLI probe was attempted three times and blocked by injected `EIO reading .../src/farmbench/cli/commands/verify-run.ts` on every attempt; no live model provider was invoked. Findings rest on source-verified caller chains and `docs/reference/scripted-year-baseline.json`; probe unreproducibility is recorded as an Info finding.

## Verdict

**Partially ready.** The price-to-cash and expiry-gate mechanics are genuinely live (and the v1 dead food-safety/provenance seams are now wired), but the published prices are uncalibrated provisional constants outside the catalog/calibration chain, the finished-lot opportunity steers the agent to an unrelated contract tool, and no committed 365-day artifact shows any value-added field or sale.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_value_added_status` exposes lot price/revenue; `get_observation` exposes counts only; opportunity mis-steers finished lots. |
| 2. Lines | [stage-2-lines.md](stage-2-lines.md) | Lines/yields/shelf lives load and tools are registered, but prices are provisional constants with no catalog or calibration rows. |
| 3. Price helper | [stage-3-price-helper.md](stage-3-price-helper.md) | `finishedGoodPriceCentsPerKg` has four live production callers and authors the sale quote. |
| 4. Sale tool | [stage-4-sale-tool.md](stage-4-sale-tool.md) | Private `sellFinishedGoodLot` settles cash via `sell_product`/`sell_direct` with provenance and food-safety gates; the prompt's literal tool name does not exist. |
| 5. Spoilage | [stage-5-spoilage.md](stage-5-spoilage.md) | `EXPIRED_PRODUCT` blocks before cash; night haircut is NAV-only with no salvage. |
| 6. Caller price | [stage-6-caller-price.md](stage-6-caller-price.md) | Caller price keys are collected into `ignoredArgs` and never used for settlement. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | `--seed 1` blocked by EIO on all three attempts; no probe result fabricated. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash and NAV folds are real, but no season artifact exercises a finished-good sale. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09, verified-working mechanics, and gaps resolved since v1. |

## Cross-cutting facts

- `PROCESSING_LINES` is a hard-coded `as const` register at `src/farmbench/engine/value-added-processing.ts:38-135`; its own comment (`:31-37`) says prices are provisional because the product catalog has no `processed_*` rows. No `processed_*` rows exist in `src/farmbench/catalog` and no calibration band covers them. [[lat.md/catalog-domains#Schema and validation]] [[lat.md/validity#Calibration and performance]]
- `finishedGoodPriceCentsPerKg` is defined at `src/farmbench/engine/value-added-processing.ts:145-153` and has four live production callers: `src/farmbench/tools/registry/markets.ts:91,544`, `src/farmbench/tools/registry/market-channels.ts:256` and `src/farmbench/tools/registry/value-added-processing.ts:84`.
- `sellFinishedGoodLot` is a private helper at `src/farmbench/tools/registry/markets.ts:77-178` with no tool registration; it is called only from `sell_product` at `:550`. `sell_direct` has its own finished-good branch at `src/farmbench/tools/registry/market-channels.ts:373-388,545-585`.
- Spoilage rejection is `code:'EXPIRED_PRODUCT'` at `markets.ts:112` and `market-channels.ts:380`; night spoilage runs through `advanceProcessingNight` (`value-added-processing.ts:588-628`) wired from `src/farmbench/engine/labor-system.ts:554`.
- The food-safety gate is live: `finishedGoodSaleBlock` (`src/farmbench/engine/food-safety.ts:213-223`) is called at `markets.ts:135-152`; provenance is checked at `markets.ts:113-134`. Both were dead on the sale path in v1.
- Buyer standing is route-dependent: `sell_product`'s finished-good branch (`markets.ts:544-573`) makes no reputation call, while `sell_direct` updates `counterpartyStanding` (`market-channels.ts:638-661`). [[lat.md/community-welfare#Counterparty reputation]]
- Reference baseline `docs/reference/scripted-year-baseline.json:4-45` and its 12 `mechanicScenarios` (`:48-330`) contain no value-added scenario; seed 1 profit is −470,673c, seeds 2/3 +883,993c / +1,511,275c. [[lat.md/validity-evidence#Baselines]]
- Four-phase/365-day clock: `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; dual-basis NAV folds inventory `valueCents` at `src/farmbench/engine/scoring.ts:377`. [[lat.md/simulation#Phase clock]]
