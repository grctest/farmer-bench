# Consequence audit - dairy cow and milk (`dairy_cow`)

Source-first refresh of the dairy consequence chain: missed milking / mastitis / dirty tank ->
SCC and grade loss -> warm bulk tank and spoilage -> hold/dump -> processor refusal -> discarded
milk, cull/replacement cost and persisted records.

## Scope

- Enterprise: catalog species `dairy_cow` (6-40 head, `freestall/parlor + bulk tank`,
  22 kg feed / 80 L water per head, products `milk`, `beef-calf`, `cull-cow`, `manure`).
- Manure anchors `facility_dairy_freestall_medium`/`_large`; `water_system`, milking parlor and
  bulk tank are coupling structures.
- Shared systems only as coupling paths.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, not executed |
| Ruleset | `standard` (prompt default). Source note: `src/farmbench/engine/run-config.ts#resolveRunConfig` resolves `realism_v1`; detail resolves `individual` |
| Opening scenario | canonical; only layer `H-001` seeded (`src/farmbench/engine/scenario.ts#LIVESTOCK`), dairy herd bought through `buy_livestock` |
| Observability / detail | `full` / `herd` (`dairyPerCow`/`advanceDairyCows` add per-cow rows under `individual`) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (one lactation + dry period); 730 for SCC/hold carry-over |

No runtime probe was authorized.

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed: none**, **historical**.
Projections are never treated as milk-lot settlement.

## Overall verdict

**Partially functional.** Technical support: **partial**. Economic support: **partial**.

Strengths (source-verified): missed sessions cut yield 15% each and cannot be repaid by a double
session (`src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`); SCC/grade/component
pricing and discount (`#milkSccDiscountFactor`, `#deriveMilkComponents`,
`#milkComponentPricing`); tank physics with passive heat leak and a graded dump share
(`#nextTankTempC`, `#tankDumpShare`); the sale gate reads the unclamped head-weighted tank
temperature (`#headWeightedTankTempC`, `#milkOutletBlock`) so a warm herd cannot be averaged away;
HPAI adds a milk hold (`src/farmbench/engine/livestock-reportable.ts#applyDairyHpaiMilkHold`).

Gaps: per-head manure handling wage posted only for swine
(`src/farmbench/engine/livestock-tick.ts`); disposal compounding one-shot
(`src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`); pen-cleaning care
reason feedlot-only (`src/farmbench/engine/care.ts#penCleaningDueDays`) despite freestall bedding.
No runtime lactation was executed, so gate 10 is not verified.

## Coverage caveats

- No runtime evidence; seeded SCC, tank temperatures and cash are not claimed.
- Prior dairy audit findings are historical leads only.
