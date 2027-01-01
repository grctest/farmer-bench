# Verification

Re-verified 2026-12-29 against the current `src/`, `lat.md/` tree with fixed-seed
`--seed 1` dispatcher probes (no LLM provider, no 365-day loop).

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | `registry/machinery.ts:856,1715` | 3 |
| `src/farmbench/engine/machinery.ts#fullConditionValueCents` | yes | yes | `registry/machinery.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `shop.ts` | many |
| `src/farmbench/engine/machinery.ts#resaleValueCents` (state field) | yes | yes | `scoring.ts:862`, `observe-views.ts`, `registry/machinery.ts:855` | many |
| `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` | yes | yes | `registry/machinery.ts:1650`, `machinery-auction.ts` | 3 files |
| `src/farmbench/engine/machinery.ts#machineBookValueCents` | yes | yes | `registry/machinery.ts:1651`, `observe-views.ts:2799` | 4 files |
| `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | yes | yes | `registry/machinery.ts:1701` | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `registry/observe.ts:350` | 34 |
| `MACHINE_IN_USE` | yes | yes | `registry/machinery.ts:1562` (and auction/cancel paths) | 10+ |

## Dispatcher probes run (all `--seed 1`)

| Probe | Command (script in `/tmp`) | Result |
|---|---|---|
| sell two opening machines + forged price | `probe-sell-machine.seed1.ts` | `OK`; gross 825,000/750,000; caller `priceCents` in `ignoredArgs`; book 0; gain = proceeds |
| condition ladder / repair economics | same | 100→9,166,667 … 0→0; +20 repair quote 165,000 vs resale gain 275,000 |
| bound work order sale | `probe48_bind3.ts` | `MACHINE_IN_USE` with `workOrderIds:["WO-MACHINE-SALE"]` |
| observation before sale | `probe48_obs2.ts` | `sales.assetSales.machines` = 4 rows (10-machine fleet), no condition; `bookCents` 9,166,667 for `combine_class7` |
| cross-asset book poisoning | `probe48_cross.ts` | buy 900,000 → opening sale book 900,000/loss 114,750 → bought sale book 0/gain 639,750 |
| buy → repair → sell loop | `probe48_loop.ts` | buy 472,500, repair 39,150, sell 240,352; net cash −271,298 |
| 24-tick idle walk | `probe48_ticks.ts` | condition, hours, resale, NAV machinery all unchanged |
| opening fleet marks | `probe48_sum.ts` | stored = quote = 5,130,000 across 10 machines; NAV machinery 5,130,000 |

## Test-suite checks

- `bun test tests/unit/engine/p0-machinery-integrity.test.ts` → 6 pass / 2 fail
  (opening-fleet book basis; auction relist second-settle `VALIDATION_ERROR`).
- `bun test tests/unit/runner/tool-dispatcher-continued.test.ts` → 8 pass / 13
  fail overall; the machine sale test fails on fixture operator `W-001`.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/machinery-labor.md` (Machinery wear, Acquisition and auctions) | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/scoring.md` (NAV and outcomes, bucket bases) | yes |

## Gaps

- No full 365-day tick loop was run (run note caps probes at a small number of
  ticks; capped at 24 ticks). Recorded as `gap` in stage 8.


## Re-verification after fixes (2026-12-31)

Commands run against the fixed tree (targeted only):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/p0-machinery-integrity.test.ts` | 8 pass / 0 fail (was 6 pass / 2 fail) |
| `bun test tests/unit/runner/tool-dispatcher-continued.test.ts -t "prices machine purchases and sales"` | 1 pass (fixture operator fixed to `W-owner`; forged price args rejected) |
| `bun test tests/unit/engine/used-equipment-sale-v2.test.ts` | 3 pass / 0 fail (new regression tests: cross-asset book basis, undelivered/in-repair gates, pre-sale projection) |
| `bun test tests/unit/engine/p0-observation-exposure.test.ts` | 16 pass / 2 fail (two pre-existing failures in grain-lot and parked-order slices, unrelated to machinery sale) |
| `bun test tests/unit/engine/enh-repair-quote-authority.test.ts` | 4 pass / 1 fail (pre-existing auction authority-ceiling expectation mismatch, unrelated to this report's edits) |
| `bun prompt_results/agent-sales-readiness-v2/48-used-equipment-sale-farmer/probes/probe-sell-machine.seed1.ts` | Probes now show: forged `priceCents` rejected by validation; opening sale `planter_8row` books 1,538,462 (loss 825,962); `bookValueAtNegativeEquipmentLedger` returns 900,000 (no poisoning); undelivered subsoiler returns `MACHINE_NOT_DELIVERED` |
| scoped `tsc --noEmit` over touched files (temporary tsconfig, removed after) | exit 0 |
| `bunx biome check <touched files>` | no errors in our edits (remaining fixable import-order warning in observe-views.ts pre-existed) |

Note on caller price handling: the audit probe originally observed `OK` with
`ignoredArgs: ["priceCents"]`; the current schema closes that key, so a forged
price now returns `VALIDATION_ERROR` before the handler. Caller prices are still
rejected and the engine quote remains authoritative.
