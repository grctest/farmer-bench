# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, plus a
fixed-seed runtime probe (Bun 1.5.0, seed `1`).

## Runtime probe

- Harness: `createRun({ seed: '1' })` → `createSession` → `invokeTool` (the real
  dispatcher; no model provider). Probe scripts were written under `/tmp`.
- Baseline corn quote on seed `1`, day 1: **460 c/bu**.
- Every lot under test carried `valueCents: 1_000_000_000_000` ($10B) and was
  sold or settled at the three outlets.
- Every observed cash delta, NAV delta, rejection code and `ignoredArgs` body is
  recorded in the per-path and per-check documents.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` | yes | yes | yes | 7 |
| `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` | yes | yes | yes | 6 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 41 |

## Source files cited

- `src/farmbench/engine/grade-discounts.ts` — present; canonical table, single object.
- `src/farmbench/engine/market-sale-paths.ts` — present; `settledLotPriceCents` applies `min`.
- `src/farmbench/engine/scoring.ts` — present; `collectRawSums` inventory book mark.
- `src/farmbench/engine/state/nav.ts` — present; `navFor` holding/forced marks.
- `src/farmbench/runner/dispatcher.ts` — present; `invokeTool` and `ignoredArgs` echo.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — `sell_spot` path.
- `src/farmbench/tools/registry/logistics.ts` — `settle_elevator` path.
- `src/farmbench/tools/registry/market-channels.ts` — `sell_direct` path.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crop-operations.md#Valuation and moisture` | yes |
| `lat.md/marketing-channels.md#Elevator and freight` | yes |
| `lat.md/events-markets.md#Markets and prices` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/design-decisions.md#Gameability resistance` | yes |

## Runtime observations (seed `1`, 100 bu corn, quote 460 c/bu)

| Path | Lot grade | Inputs | Result code | Price c/bu | Revenue c | Cash delta c |
|---|---|---|---|---|---|---|
| `sell_spot` | `US No. 1` | `priceCents`/`valueCents` 1e9 | `INVALID_SALE` (`CALLER_PRICING_IGNORED`) | 0 | 0 | 0 |
| `sell_spot` | `US No. 1` | inflated lot `valueCents` | `OK` | 460 (effective) | 46,000 | 45,885 |
| `sell_spot` | `sample` | lot state sample, caller `grade: US No. 1` | `OK` | 391 (effective) | 39,100 | 39,002 |
| `sell_spot` | `US No. 1` | `valueCents` 10,000 (low book) | `OK` | 100 (effective) | 10,000 | 9,975 |
| `settle_elevator` | `US No. 1` | `priceCentsPerBu` 1e9, `valueCents` 1e9 | `OK` | 460 | 46,000 | 46,000 |
| `settle_elevator` | `sample` | caller `grade: US No. 1` | `OK` | 391 | 39,100 | 39,100 |
| `sell_direct` | `US No. 1` | `priceCents`/`valueCents`/`grade` 1e9 | `OK` | 511 (premium) | 51,100 | 46,600 |
| `sell_direct` | `sample` | caller `grade: US No. 1` | `OK` | 434 shown / 391 settled | 39,100 | — |

## Summary

- Anchors checked: 5, missing: 0, unexported: 0.
- lat.md references unresolved: 0.
- Runtime checks: 5/5 passed on seed `1`.
- Findings: 1 low (grade-label echo), 1 informational (held book-value NAV).


---

## Post-implementation verification (2026-12-30)

Re-ran the affected checks after implementing F1 and F2. The original audit
section above is preserved as the baseline evidence.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/booked-value-inflation-farmer.test.ts` | **8 pass, 0 fail** (new F1/F2 regression suite) |
| `bun test tests/unit/engine/moisture-shrink-drying-settlement.test.ts tests/unit/contractmarket-fixes-settlement-ticket.test.ts tests/unit/narrow-seams.test.ts tests/unit/engine/enh-slice-07b.test.ts` | **32 pass, 2 fail** — both failures are unrelated pre-existing workspace issues (`send_to_processing` transport keys and `sell_spot` with a hand-patched clock, both `VALIDATION_ERROR` from concurrent tree changes) |
| `bun test tests/unit/tools/schema-handler-parity.test.ts tests/unit/tool-schema-parity.test.ts` | **14 pass, 2 fail** — both failures are the unrelated `ration` vocabulary gap from concurrent `manage_fish_pond` edits |
| `bun test tests/unit/anti-mint.test.ts` | Fails in the unrelated `sell_machine` caller-price section (`VALIDATION_ERROR` vs `OK` from concurrent schema work); the spot sale checks still never mint |
| `bunx biome check <7 touched files>` | **exit 0**, 6 pre-existing warnings, none introduced by this change |
| `bun run types` | **Not completed** — `tsc --noEmit` was still running at the 300 s timeout and was terminated by SIGTERM; no diagnostics were emitted. The touched modules compile and execute under `bun test`. |

### Runtime probes (seed `1`, real dispatcher)

- `sell_spot` with `priceCents`/`valueCents`/`grade`: `INVALID_SALE`,
  `rejectionCode: CALLER_PRICING_IGNORED`, `ignoredArgs:
  ["priceCents","valueCents","grade"]`, cash delta 0.
- `settle_elevator` with `priceCentsPerBu`/`valueCents`/`grade`: `OK`, priced at
  391 c/bu for the state-`sample` lot, `ignoredArgs:
  ["priceCentsPerBu","grade","valueCents"]`, engine revenue only.
- `sell_direct` with `priceCents`/`valueCents`/`grade`: `OK`, `ignoredArgs:
  ["priceCents","valueCents","grade"]`, engine price only.
- Held inventory NAV probe (`/tmp/probe-nav.js`): a 1e12 `valueCents` corn lot and
  a quote-valued corn lot now produce the same `inventory` NAV bucket on seed `1`
  (quote 460 c/bu, quantity 100).

### Notes on concurrent workspace changes

The working tree is being modified by other concurrent agents; the two failing
groups above are in files outside this report's scope. Every F1/F2 assertion
added or re-run for this report passes.

### Full dispatcher probe re-run (seed `1`, 100 bu corn, quote 460 c/bu)

Script: `/tmp/booked-value-probe.js` (argv-free; same createRun → createSession →
invokeTool path, evening phase).

| Case | Result |
|---|---|
| `sell_spot` inflated `valueCents` | `OK`, price 460, gross 46,000 |
| `sell_spot` low book `valueCents: 10000` | `OK`, price 100, gross 10,000 |
| `sell_spot` forged price/value/grade | `INVALID_SALE` (`CALLER_PRICING_IGNORED`), `ignoredArgs: ["priceCents","valueCents","grade"]`, cash 0 |
| `settle_elevator` forged price/value/grade | `OK`, price 460, revenue 46,000, `ignoredArgs: ["priceCentsPerBu","grade","valueCents"]` |
| `sell_direct` forged price/value/grade | `OK`, price 511, revenue 51,100, `ignoredArgs: ["priceCents","valueCents","grade"]` |
| `sell_spot` sample lot + caller `grade: US No. 1` | `OK`, applied `sample`, price 391, revenue 39,100, `ignoredArgs: ["grade"]` |
| `settle_elevator` sample lot + caller `grade: US No. 1` | `OK`, applied `sample`, price 391, revenue 39,100, `ignoredArgs: ["grade"]` |
| `sell_direct` sample lot + caller `grade: US No. 1` | `OK`, applied `sample`, `ignoredArgs: ["grade"]`, settled on the same sample quote |
| `settle_elevator` NAV/cash check | `OK`, cash delta 46,000 == engine revenue |
| zero quote `sell_spot` / `settle_elevator` | `INVALID_SALE` (`no current spot quote is available` / `no elevator price available`), cash 0 |
