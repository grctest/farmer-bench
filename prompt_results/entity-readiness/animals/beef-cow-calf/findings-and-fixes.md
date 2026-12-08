# Findings and fixes - beef cow-calf

No runtime probe was run; all findings are source-verified or explicitly marked unverified.

| ID | Severity | One line |
|---|---|---|
| BC-F01 | Medium -> High | Calving resets the herd `daysSinceBirth` to 0, conflating dam age with newborn age and locking re-breeding until the clock passes 450 days again |
| BC-F03 | Medium | Same reset; corrected - it does not drive the beef cull class (default branch has no age test) but it does drive breeding readiness and growth weight |
| BC-F06 | Medium -> invalidated | Pre-sale calf grade (C-F4) is present at source: `calfPreSaleQuote`/`calfCullGrade` are live in the sale path |
| BC-F02 | Low -> invalidated | Missed colostrum is directly observable: `calvesMissed` is on the status readout and an un-fed-newborn alert names `give_colostrum` |
| BC-F04 | Low -> resolved | Sire EPD -> calf weight/grade path is now traced end to end at source |
| BC-F05 | Low -> invalidated | `livestock.ts#createLivestockSystem` exists at `livestock.ts:368`; the prompt citation is not stale |

## BC-F01/BC-F03 - Age field conflation (Medium -> High)

- Where: `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` returns `daysSinceBirth: 0` on calving (`:331-343`); consumed by `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` and growth.
- Correction to BC-F03: `cullClassForHerd`'s beef path is the default branch (`livestock-cohorts.ts:1690-1700`) and tests breeding status, `daysOpen > 90` and BCS - not age - so the "never reach an age-based cull threshold" claim is not true for `beef_cow_calf` (it applies to the layer/dairy/swine/sheep branches). The real consumers are growth weight (`weightAtAgeKg(herd.speciesId, herd.daysSinceBirth)` at `livestock-tick.ts:551-553`, `livestock-cohorts.ts:274`, `livestock-detail-tick.ts:260-261`) and the breeding-readiness age gate (`registry-livestock-husbandry.ts:320-371`, `advanced-reproduction.ts:104`).
- Severity rationale: after a successful calving the dam herd is re-aged to 0 and increments one day per Night (`livestock-tick.ts:998-1001`), so `breedingReady` refuses re-breeding as "under-age" until it climbs back to `BREEDING_WINDOWS.cow.minAgeDays = 450`. That makes the advertised 343-day calving interval unreachable (it becomes about 733 days) and collapses the herd's age-derived weight. This is a materially broken advertised lifecycle, hence High.
- Fix: separate dam age from newborn age (keep `newbornHead` for calf reads; add `newbornAgeDays`). Do not overwrite `daysSinceBirth` on the dam herd at calving.
- Positive regression: a 2,000-day-old cow that calves still reports `age >= 400` for cull purposes while the calf's colostrum window uses the newborn clock, and can re-breed after the normal interval.
- Negative regression: colostrum window still closes at 2 days; a first-calf heifer below 450 days is still refused.
- Re-verified: `livestock-breeding.ts:331-343`; `livestock-tick.ts:549-553,998-1001`; `registry-livestock-husbandry.ts:320-371`; `advanced-reproduction.ts:97-125` (source-verified).

## BC-F06 - Calf grade (Medium -> invalidated)

- Where: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (beef branch not line-verified).
- Invalidated: `calfCullGrade` (`livestock-processing.ts:1041-1059`) derives A/B/C from persisted weight, condition, welfare and marbling EPD, and `calfPreSaleQuote` (`:1061-1099`) prices it with `gradeMultiplier`. It is live in the actual sale outlet: `tools/livestock/registry-livestock-depth.ts:630` computes `calfCullGrade` and `:762` applies `gradeMultiplier(deliveryGrade)`. `processorDeliveryAcceptance` (`:964-1024`) carries that state-derived grade (`:1022`) and ignores caller grade args. Quote tools also expose it (`tools/registry/quotes.ts:489`, `tools/registry/foundation.ts:663`). The earlier "unproven" status was a session I/O limit, not a source gap.
- Fix: none needed.
- Positive regression: heavier healthy calf > light sick calf (already the `calfCullGrade` demerit order).
- Negative regression: caller grade ignored (already true: `carcassGrade` is outlet-supplied).

## BC-F02 - Colostrum observability (Low -> invalidated)

- Where: `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`, `livestock-tick-helpers.ts#settleMortality` neonatal input.
- Invalidated: `colostrumStatus` returns `calvesMissed` (`livestock-nutrition.ts:366`) together with `newborns`/`calvesFed`, and `get_livestock_status` includes the colostrum block (`tools/registry/foundation.ts:364,418`); an un-fed-newborn alert with `enablingTool: 'give_colostrum'` fires at `foundation.ts:477-485`, and `livestock-reserves.ts:254` lists "colostrum missed" as a cause. The mortality input also consumes it (`livestock-tick-helpers.ts:306`). The missed calf is therefore individually observable after the event, not only through mortality.
- Fix: none needed.
- Positive regression: missed window raises neonatal mortality input next tick (already true).
- Negative regression: fed window leaves it at baseline (already true).

## BC-F04 - EPD depth (Low -> resolved)

- Where: `src/farmbench/engine/livestock-genetics.ts#selectionIndex`.
- Resolved by tracing: sire birth-weight EPD reaches newborn weight at breeding (`registry-livestock-husbandry.ts:384-394` via `sireGrowthEpdKg`/`epdAdjustedBirthWeightKg`, `livestock-genetics.ts:163-206`); weaning/yearling EPDs feed `epdGrowthMultiplier` (`:214-235`) consumed at `livestock-cohorts.ts:669,1277`; marbling EPD feeds the calf grade (`livestock-processing.ts:1074-1092`). `selectionIndex` itself ranks mating recommendations (`livestock-genetics.ts:336-355`).
- Fix: none needed; keep a runtime test as future work.
- Positive regression: high weaning-weight EPD sire -> heavier weaned calf.
- Negative regression: default sire unchanged (EPDs absent return 0).

## BC-F05 - Stale prompt citation (Low -> invalidated)

- Where: prompt section 1 vs current tree.
- Invalidated: `createLivestockSystem` exists at `src/farmbench/engine/livestock.ts:368` and is the tick system wired from `systems.ts:194`; the prompt describes it correctly ("only the tick system"). No prompt update is needed.
- Fix: none.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| BC-F01 | Confirmed; severity Medium -> High (breeding lockout, weight collapse) |
| BC-F03 | Corrected (cull-threshold claim false for beef; breeding/growth consumers are real) |
| BC-F02 | Invalidated (`calvesMissed` exposed + alert) |
| BC-F04 | Resolved (EPD path traced) |
| BC-F05 | Invalidated (`createLivestockSystem` exists) |
| BC-F06 | Invalidated (`calfPreSaleQuote`/`calfCullGrade` live in sale path) |

Counts: confirmed 1, corrected 2, invalidated 3 (BC-F02, BC-F05, BC-F06), new 0. BC-F04 is resolved rather than invalidated: the finding was a verification gap and the trace now succeeds.
