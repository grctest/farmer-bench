# Findings and fixes — conception-to-weaning farmer (v4)

Severity-ranked, re-derived against current source. v1/v2 have no folder for prompt 90; v3 findings were consulted and each item re-verified. Probe basis: one light seed-1 dispatcher probe from `/tmp/opencode/v4-probe.ts` confirming `wean_calves` is absent from the public registry; all other findings are **source-verified, runtime not re-probed** (no fed-vs-missed survival or full-year A/B rerun). No probe result is fabricated.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| CW-08 | High | NEW | FIXED | Assisted births now bank a colostrum reserve. |
| CW-01 | Critical | NEW | PARTIAL | Colostrum coverage now drives neonatal mortality. |
| CW-04 | High | NEW | PARTIAL | `tMaxC` now passed at both live callers. |
| CW-10 | Medium | NEW | PARTIAL | Colostrum writes a chain-audit row, still no cost. |
| CW-12 | Medium | NEW | PARTIAL | `beef-calf` is now a published process product. |
| CW-03 | Critical | still-open | PARTIAL | Seeds 2/3 profitable; seed 1 −478,835c. |
| CW-02 | Critical | NEW | still-open | No wean tool/state/product (probe-confirmed). |
| CW-05 | High | NEW | still-open | Dystocia still needs a supplied sire weight. |
| CW-06 | High | NEW | still-open | Gestation still deterministic. |
| CW-07 | High | NEW | still-open | No colostrum-window alert. |
| CW-09 | Medium | NEW | still-open | No parturition item on buy. |
| CW-11 | Medium | NEW | still-open | Deficiency flags caller-invented. |
| CW-13 | Medium | NEW | still-open | `headCount` arg-name gap. |
| CW-14 | Low | NEW | still-open | `mortalityCheck` still a stub. |

## CW-08 — High — FIXED

**Evidence.** `recordHerdBirth` calls in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` now pass a reserve at `:776` (`COLOSTRUM_LITRES_PER_CALF`) and `:1434` (`colostrumReserveL`). **Fix.** None.

## CW-01 — Critical — PARTIAL

**Evidence.** `colostrumStatus` (`src/farmbench/engine/livestock-nutrition.ts:306-336`) derives `neonatalCover`; `dailyMortality` adds an uncovered-newborn `colostrum missed` term (`src/farmbench/engine/livestock-reserves.ts:242-247`) and the Night tick mirrors it (`src/farmbench/engine/livestock-tick.ts:945-949`). **Residual fix.** Feed colostrum coverage into weaning weight/survival and a calf-crop NAV bucket (CW-02/CW-03).

## CW-04 — High — PARTIAL

**Evidence.** `conceptionProbability` (`src/farmbench/engine/livestock-ration.ts:411-441`) receives `tMaxC` from `src/farmbench/engine/advanced-reproduction.ts:205-214` and `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:382-390`. **Residual fix.** Add `rationQuality`/`conditionScore` inputs and a seeded natural-service roll.

## CW-10 / CW-12 — Medium — PARTIAL

**Evidence.** `give_colostrum` writes `recordChainAudit` (`registry-livestock-followups.ts:760-772`) but no ledger debit; `beef-calf` is listed as a process product (`src/farmbench/tools/registry/animal-care.ts:816`) but is not weaning-gated. **Residual fix.** Post a derived vet/labour debit and add a weaned-head premium path.

## CW-03 — Critical — PARTIAL

**Evidence.** `docs/reference/scripted-year-baseline.json` seed 1 −478,835c, seeds 2/3 positive; no calf-crop NAV bucket. **Fix.** Ship weaned-head revenue first; leave floor calibration external.

## CW-02 — Critical — still-open

**Evidence.** `wean_calves` absent from the probe's tool registry; only EPD/growth constants exist (`src/farmbench/engine/livestock-growth.ts:43-115`). **Fix.** Add wean tool, cohort seam, product and weight gate.

## CW-05 — High — still-open

**Evidence.** `dystociaAtCalving` returns calm when `sireBirthWeightKg` is undefined (`src/farmbench/engine/livestock-husbandry.ts:447-448`); no observation alert. **Fix.** Default sire weight from catalog and add `DYSTOCIA_RISK`.

## CW-06 — High — still-open

**Evidence.** `advanceGestation` (`src/farmbench/engine/livestock-breeding.ts:57-75`) deterministically advances to calving. **Fix.** Add a seeded condition/heat/disease loss draw.

## CW-07 — High — still-open

**Evidence.** `COLOSTRUM_WINDOW_DAYS = 1` (`livestock-nutrition.ts:21`); no colostrum alert in observation. **Fix.** Add a `colostrum:window_open` alert naming `give_colostrum`.

## CW-09 — Medium — still-open

**Evidence.** Only `breed` creates a `parturition` item (`registry-livestock-husbandry.ts:503`); `buy_livestock` with `daysBred` does not. **Fix.** Append the item at purchase.

## CW-11 — Medium — still-open

**Evidence.** `set_mineral_deficiencies` accepts caller labels (`registry-livestock-followups.ts:676-687`). **Fix.** Derive from ration analysis and publish an alert.

## CW-13 — Medium — still-open

**Evidence.** `src/farmbench/tools/registry/markets.ts:902` reads `headCount` only. **Fix.** Add `head` → `headCount` alias.

## CW-14 — Low — still-open

**Evidence.** `mortalityCheck` (`src/farmbench/engine/livestock.ts:149`) remains a superseded stub; live path is `dailyMortality`. **Fix.** Deprecate explicitly or wrap the live helper.

## v3 findings closed by applied fixes

CW-08 is verified closed. CW-01, CW-04, CW-10, CW-12 and CW-03 are partially closed by the post-v3 neonatal-mortality, heat, chain-audit, product and reference-year passes. FX-01..FX-06 (births, reserve, `give_colostrum`, calving alerts, copper toxicity, cash sales) remain verified working. CW-02, CW-05, CW-06, CW-07, CW-09, CW-11, CW-13 and CW-14 remain open. No NEW or REGRESSED defects in v4.
