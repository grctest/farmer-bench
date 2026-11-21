# Agent readiness re-analysis (v2) — the swine / pork farmer

This folder re-audits whether an AI agent running **only** a hog enterprise (raising pigs for pork, feed conversion, and optionally curing/processing) can run a coherent 365-day season through FarmBench's public tool surface. It is a genuine re-derivation against the current code, not a copy of the stale v1 audit in `agent-readiness/swine-pork-farmer/`. Every claim below was checked against `lat.md/`, the root `README.md`, `agent-readiness/implementation-status.md`, `CHANGELOG.md`, the current source, and fixed-seed (`seed: '1'`) dispatcher probes.

## Scope

- **In scope:** the four-phase / 365-day clock, the public tool registry/dispatcher, buying and housing hogs, feed/ration/FCR and growth to market weight, breeding/health/withdrawal and routine piglet care, welfare and housing, live-hog and processing/carcass sale paths, curing, and NAV.
- **Out of scope:** dairy, sheep, poultry, bees, grain-for-sale, large machinery tech trees, the farmer's home life, and succession. Grain growing is in scope only as feed supply.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), then `agent-readiness/implementation-status.md` and `CHANGELOG.md`.
2. Adopted an agent's perspective: fresh `createRun({ seed: '1' })`, `createSession`, tool calls through `invokeTool` (no live model provider), advancing three interactive phases plus `end_day` per simulated day.
3. Re-derived every v1 finding from current source; traced each of the seven stages for exposed / reachable / functional status; ran fixed-seed probes for acquisition (multi-input same-day), ration/growth (with and without the phantom feed literal), withdrawal gating, processing/carcass settlement, `sell_product('pork')`, the curing path, and a full 365-day NAV run.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`. Probe results are reported as observations, not as citations.

## Bottom line (FRESH — v2)

Most v1 blockers are genuinely FIXED and were re-verified on seed 1: a same-day multi-input feed order no longer crashes (`src/farmbench/core/ids.ts#uniqueNoticeId`, applied at `src/farmbench/tools/registry/inputs.ts:268`); `process_livestock` mints a catalog-priced `pork` lot that `sell_product` settles (`src/farmbench/tools/registry/animal-care.ts:738`, `src/farmbench/engine/animal-enterprises.ts:29`); provider schemas now expose `species`/`head`/`quantityKg` (`src/farmbench/tools/input-schema-fallbacks.ts:24`); and `send_to_processing` now gates on withdrawal/quarantine and pays weight × headcount at catalog `pork` price rather than cull-cow value (`src/farmbench/tools/registry/markets.ts:1298-1309`, `:1359-1375`). Buying 40 head no longer trips the genetics cap (`GENETICS_LEDGER_CAP = 400`, `src/farmbench/engine/livestock-cohorts.ts:75`).

**What still breaks NOW:**

- **Phantom feed halves growth (SP-1).** `SPECIES_RATIONS.swine.required` still includes `fodder-roots` (`src/farmbench/engine/livestock-ration.ts:81`), which is absent from the feed catalog; missing it applies a 0.45 gain multiplier (`src/farmbench/engine/livestock-husbandry.ts:146`). Seed-1 A/B: 102.5 kg at day 122 with buyable components vs 140 kg when the literal `fodder-roots` string is supplied.
- **Curing is still a dead end for pork (SP-4 / SP-3).** `curing.inputProductId = 'meat'` (`src/farmbench/engine/value-added-processing.ts:83`) and `processValueAddedBatch` requires a kg lot with `productId === 'meat'` (`:271-272`), but the only pork lot is lb-denominated `pork` from `process_livestock`, and `manage_livestock collect product=pork` is rejected by the per-product seam guard (`src/farmbench/tools/livestock/registry-livestock.ts:478`). Probe: `process_value_added_batch` on a pork lot → `INVALID_QUANTITY`; collect → `VALIDATION_ERROR`.
- **No profitable pig-only year (SP-5).** A 365-day grow-out ended at 20,626,803¢ vs 27,486,000¢ opening (profit −6,859,197¢) with the sale failing because the herd died off unattended; purchase price is 30,000¢/head (`src/farmbench/catalog/data/animals/animals.json:110`) vs ~12,000¢/head live-weight payout. The reference loses ~$50k/yr on all seeds and has no profitability floor (`agent-readiness/implementation-status.md:183`).
- **Truth/decision drift:** observation still hides weight and processor readiness (`src/farmbench/engine/observe.ts:163`), pig manure is billed at the beef-cow rate (`src/farmbench/engine/manure-storage.ts:162-166`), calibrated FCR/curve helpers are re-exported but never wired (`src/farmbench/engine/livestock.ts:4-9`), species keys diverge (`swine`/`sow`/`hog`/`swine_finish`), and colostrum is a no-op.

Verdict: the narrow pig strategy is now **end-to-end operable for live-hog sale** (buy, feed, grow, process, settle cash) but **not a correct, profitable, or fully observable playable path**. Remaining failures are feed-catalog data, a curing raw-input regression, calibration, and drift — not missing tools or crashing wiring.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| SP-1 | High | STILL OPEN | Phantom `fodder-roots` ration component halves feed-conversion gain; seed-1 A/B 102.5 kg vs 140 kg. |
| SP-2 | Medium | STILL OPEN | Species-key drift: `swine`/`sow`/`hog`/`swine_finish`; `buy_livestock` rejects `pig`/`hog`. |
| SP-3 | Medium | STILL OPEN | No daily pork collection; per-product seam guard blocks `collect product=pork`, so no kg raw-meat lot exists. |
| SP-4 | High | STILL OPEN | Curing line wired to `meat`/kg, unreachable from the lb `pork` lot; cured product cannot be produced. |
| SP-5 | High | STILL OPEN | No profitable pig-only year; purchase/feed vs payout uncalibrated, no profitability floor. |
| SP-6 | Medium | STILL OPEN | Pig manure billed at beef-cow rate in the storage seam (25 vs 1.5 kg/head/day). |
| SP-7 | Medium | STILL OPEN | Calibrated FCR/mortality/growth helpers re-exported, not used by the live tick. |
| SP-8 | Medium | STILL OPEN (partial) | `HerdObservation` omits weight/stage/readiness and processor slots; no pork-specific opportunity. |
| SP-9 | Medium | STILL OPEN | `herdDiscipline` early-returns for unmanaged herds; bunk/heat/creep/ration mechanics inert until a feed seam exists. |
| SP-10 | Low | STILL OPEN | Colostrum reserve never seeded at birth; piglet colostrum is a no-op. |
| SP-11 | Low | STILL OPEN | ASF not reportable; calibrated `asfSwine` response has no caller. |
| SP-12 | Low | STILL OPEN | Routine procedures (dehorn/hoof-trim/dental) are ungated by species. |
| SP-13 | Low | STILL OPEN | Auction bids anchored on book value; processor deliveries not counted as repeat sales. |
| SP-14 | Low | STILL OPEN | `buy_livestock` derives cash by subtraction instead of the ledger. |
| SP-15 | Low | STILL OPEN | `manage_processor_queue` is only a `manage_livestock` action, not a registered tool. |
| SP-16 | Low (NEW) | STILL OPEN | Prompt names `get_market_status`, which is not a registered tool. |
| SP-17 | Medium (NEW) | STILL OPEN | `feedLivestock` draws only the single `inventoryLotId`; the `components` ration list is advisory and other lots are never consumed. |
| SP-F1 | — | FIXED | Same-day multi-input notice ids deduplicated; no crash. |
| SP-F2 | — | FIXED | `process_livestock` mints catalog-priced `pork` lot; `sell_product('pork')` settles cash. |
| SP-F3 | — | FIXED | Provider fallback schemas include `species`/`head`/`quantityKg`/`unit`. |
| SP-F4 | — | FIXED | Withdrawal + quarantine + sale gate enforced on both processing paths. |
| SP-F5 | — | FIXED | Genetics ledger cap 400; large purchases no longer crash the next tick. |
| SP-F6 | — | FIXED | Processor payout = catalog price × dressed weight × headcount; welfare premium reaches cash; cull-cow exploit removed. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — `get_herd_status`, market/weight-class reads, care-due and processing notices, opportunity levers |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Acquisition — `buy_livestock`, `order_input`, `mix_tmr`, housing/stocking caps, schema discoverability |
| [stage-3-feeding.md](stage-3-feeding.md) | Feeding — `SPECIES_RATIONS`, `evaluateRation`, FCR/growth, the phantom `fodder-roots` seam, reserve coverage |
| [stage-4-breeding-and-health.md](stage-4-breeding-and-health.md) | Breeding & health — sow windows, farrowing/colostrum, treatment + withdrawal, routine procedures, reportables |
| [stage-5-welfare-and-housing.md](stage-5-welfare-and-housing.md) | Welfare & housing — welfare/premium, confinement bands, discipline, manure, dead stock |
| [stage-6-sale-and-processing.md](stage-6-sale-and-processing.md) | Sale & processing — `sell_product('pork')`, `send_to_processing`, processor capacity, curing |
| [stage-7-profit.md](stage-7-profit.md) | Profit — 365-day NAV result on seed 1 and its causes |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1 status + evidence, exact file/symbol fixes |

## Severity legend

- **High** — blocks a correct/profitable pig year or corrupts a core production mechanic (feed conversion, curing, economics).
- **Medium** — a survivable but material gap: dead/incorrect mechanics, naming drift, or missing decision information visible to the agent.
- **Low** — hygiene/calibration drift with little practical impact on a pig season.
- **Status FIXED** — verified against current source and, where relevant, a seed-1 probe. **STILL OPEN** — reproduced or confirmed present in current code. **NEW** — not raised in the v1 audit.
