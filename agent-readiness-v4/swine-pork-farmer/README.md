# Swine / pork farmer — agentic readiness audit (v4)

A fresh current-state audit of whether an AI agent can buy pigs, feed phase rations, manage health/welfare, grow them on a feed-conversion curve, and sell pork through live or processing/carcass paths over 365 days. v4 re-derives every v3 finding against the current tree; v1/v2/v3 folders were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: rations/TMR/FCR, growth/calibration, breeding/health, welfare/housing, routine procedures, live/processing/carcass sale paths, optional curing, and profit (`prompts/13-swine-pork-farmer.md` §3).
- Out of scope: dairy, sheep, poultry, apiary except shared livestock handlers; grain growing only as feed.

## Method

1. Read `prompts/13-swine-pork-farmer.md` in full; read v3 README + findings + stage docs and consulted v1/v2; read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation, persona sections).
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, or `FIXED`-with-residual finding. All cited symbols/lines were confirmed. A light seed-1 probe checked tool registration (`get_market_status: false`, `get_processor_queue: true`) and three read tools; full-season probes were not re-run. All other findings are **source-verified, runtime not re-probed**; no probe result is fabricated.
3. Consulted `scripts/check-reference-year.ts` / `docs/reference/scripted-year-baseline.json` for the profitability finding.

## Fresh bottom line

The pig branch is **largely wired and money-correct**: all v1 blockers are fixed (same-day orders, `sell_product('pork')`, curing, schemas, feed SKU, processor paths, withdrawal, calibrated growth/FCR, colostrum, cash bookkeeping, processor queue). Post-v3 work closed two more: the housing guide matrix is now consumed by welfare (`src/farmbench/engine/livestock-welfare.ts:13,106`, SP-9 part) and the ASF response is finally used — `CALIBRATED_DISEASE_RESPONSE.asfSwine` is consumed via `SWINE_REPORTABLE_PATHOGENS` (`src/farmbench/engine/livestock-reportable.ts:38,61`, SP-11), with PRRS added. The published reference flags are verified bidirectionally with 2/3 profitable and seed 1 unprofitable (SP-5 remains PARTIAL).

Genuinely **still-open**: cured-good *sale* price remains a provisional 3000¢/kg register (`src/farmbench/engine/value-added-processing.ts:126`) but batch booking value now comes from source plus cost (`:417-424`), so SP-18 is PARTIAL rather than open; `components` is declarative and only one lot is consumed (SP-17); species keys still diverge (`sow`/`hog`/`swine_finish`/`swine`, SP-2); observation still hides stage/ready-for-market/processor slots (SP-8); the `herdUnderManagement` gate leaves unmanaged herds unscored (`src/farmbench/engine/livestock-husbandry.ts:49,179`, SP-9 residual); opening herds have no water reserve (SP-19); auction book value is not market-priced (SP-13); and `get_market_status` is still not a registered tool (probe confirmed, SP-16). No REGRESSED defects.

Verdict: a correct pig year is reachable and settles, but price calibration, decision observability and several naming/species-key seams remain.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 / SP-F1 | High | FIXED | Same-day input orders no longer crash (`uniqueNoticeId`). |
| F2 / SP-F2 | High | FIXED | `sell_product('pork')` settles at catalog price. |
| F3 / SP-3/4 | High | FIXED | Raw-meat collect and curing reachable; cured goods sell. |
| SP-5 | High | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no pig-specific band. |
| SP-18 | Medium | PARTIAL | Booking-time value mint closed; provisional 3000¢/kg sale-realisation register remains. |
| SP-17 | Medium | PARTIAL | `components` declarative; only one lot consumed. |
| SP-2 | Medium | PARTIAL | Species keys `sow`/`hog`/`swine_finish`/`swine` still diverge. |
| SP-8 | Medium | PARTIAL | Observation hides stage/readyForMarket/processor slots. |
| SP-9 | Medium | PARTIAL | Housing matrix consumed; `herdUnderManagement` gate residual. |
| SP-7/SP-6 | Medium | FIXED | Calibration helpers and pig manure rate wired. |
| SP-19 | Low | still-open | Opening herds have no water reserve; day-1 urgency not surfaced. |
| SP-13 | Low | PARTIAL | Auction book value still herd-value based, not market-priced. |
| SP-11 | Low | FIXED | ASF response consumed; PRRS added to swine reportable set. |
| SP-16 | Low | still-open | `get_market_status` still not a tool (probe). |
| SP-10/12/14/15 | Low | FIXED | Colostrum, species-gated procedures, ledger cash, processor queue. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Herd/weight/market reads, processor notices |
| [stage-2-acquisition.md](stage-2-acquisition.md) | `buy_livestock`, feed/minerals, TMR, housing |
| [stage-3-feeding.md](stage-3-feeding.md) | Rations, switch penalty, bunk/heat, reserves, FCR |
| [stage-4-breeding-and-health.md](stage-4-breeding-and-health.md) | Gestation, colostrum, vaccination/withdrawal, reportable disease |
| [stage-5-welfare-and-housing.md](stage-5-welfare-and-housing.md) | Welfare bands, space/heat/parasites, dead-stock |
| [stage-6-sale-and-processing.md](stage-6-sale-and-processing.md) | `sell_product pork`, processing slots, curing, movement |
| [stage-7-profit.md](stage-7-profit.md) | Grow-out economics, cured price, published reference flags |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **High** — blocks a correct/profitable pig year or corrupts a core mechanic.
- **Medium** — survivable but material gap (uncalibrated economics, dead mechanics, missing decision data).
- **Low** — hygiene/naming/discoverability drift.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** none in v4.
