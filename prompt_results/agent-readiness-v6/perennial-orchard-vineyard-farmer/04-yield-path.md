# 04 — Yield path

**Audit context:** seed 1 (declared), standard ruleset, standard opening (field `F-001`, 40 ac, cash 10,000,000c, line 5,000,000c), 365-day horizon. Runtime not re-probed.

## Scope

Compare `record_block_yield` with `harvest_perennial_block`: bounded annual history, duplicate-year rejection, juvenile gate, quality factors, and whether caller-entered yield can create economic value without a live producer.

## Trace

| Gate | Evidence (symbol) | Class |
|---|---|---|
| Exposed | `record_block_yield` order 150.6, `harvest_perennial_block` order 150.5, domain `field_work`, phase `M/A/E`; one registration each (`tools/registry/perennial-blocks.ts:363,471`) | source-verified |
| Exposed (schemas) | `record_block_yield`: closed schema with `fieldId|field_id`, `yieldScore` (number), `dry_run`; `harvest_perennial_block`: closed schema with `fieldId|field_id`, `dry_run` | source-verified |
| Reachable | No availability predicate; handlers reject `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `NOT_BEARING`, `ALREADY_HARVESTED`, `DUPLICATE_LOT`, `PRECONDITION_FAILED`, frost gate | source-verified |
| Executed | `recordBlockYield` (`engine/perennial-blocks.ts:647`); `harvestBlock` (`engine/perennial-blocks.ts:961`) | source-verified |
| Effective | Harvest computes `perennialBlockFactor` (age, prune, crop load, frost injury, disease health, biennial mean, ±3% seeded noise) and training yield factor; writes one inventory lot `FRUIT-<fieldId>-<yearIndex>` with grade (`US No. 1` ≥0.85, `US No. 2` ≥0.7, else `sample`), recorded quality, provisional haircut 50% for strawberry; appends a real yield record and backfills skipped years | source-verified |
| Juvenile gate | `age = yearIndex − establishedYearIndex + 1`; `age < bearingAgeYears` → `NOT_BEARING`; same-year harvest on/before establishment day → `NOT_BEARING`; field-level `lastPerennialHarvestYearIndex` → `ALREADY_HARVESTED` | source-verified |
| Adversarial yield | `record_block_yield` now rejects non-finite / <0 / >1 `yieldScore` with `PRECONDITION_FAILED` (post-remediation F17-02 fix); its record is stored with `advisory: true`, and `perennialBlockFactor` filters `advisory !== true && skipped !== true` out of the biennial mean. Duplicate-year of the same kind returns `PRECONDITION_FAILED` with unchanged state. No cash/NAV is created | source-verified |
| History bound | `MAX_BLOCK_YIELD_HISTORY = 4`; `boundedYieldHistory` inserts in year order and evicts skipped markers before real harvests; `assertExpansionState` rejects >4 entries or scores outside 0..1 | source-verified |
| Scheduler/Night | No work order; harvest is synchronous. Night: frost injury stamp via agronomy; structure wear | source-verified |
| Observation | `perennial:harvest:<field>` alert when a bearing block has no real harvest after the thin window; `nextHarvestYearIndex`, `bearing`, `yearsToBearing`, `bearsWithinHorizon` in block view; harvest returns `saleRedirect: ['sell_perennial_fruit']` | source-verified |
| Ledger / NAV | Harvest posts no cash; the lot's `valueCents` enters the `inventory` NAV bucket (`collectRawSums`), so harvest does not mint NAV | source-verified |

## Detail

- **`record_block_yield` is advisory only**: the handler calls `recordBlockYield(..., true)`; the advisory flag is explicitly excluded from `perennialBlockFactor`. An agent cannot create economic value by entering a yield score.
- **`harvest_perennial_block`** is the only producer of fruit lots; quality is engine-derived (`perennialBlockFactor`) and cannot be supplied by the caller.
- **Grade thresholds** can yield `sample` (<0.7), which is refused at every sale outlet and must be disposed at a paid cost (see 05).
- **Provisional disclosure**: a strawberry lot carries `provisional: true`, `provisionalConstantId`, `provisionalHaircutPct: 50`, `provisionalUnhaircutValueCents`.
- **Frost gate**: `harvest_perennial_block` derives `dailyWeather(seed, day).tMinC` itself; a caller override is never authoritative. Its refusal echoes `ignoredArgs: ['override','frost_override']` even though the closed schema would have rejected those keys (F-08).
- **Strawberry day-2 harvest**: source arithmetic gives quality 0.889–0.917 (US No. 1), assuming a prune in the open day 1–60 window.

## Status

- Exposed: pass · Reachable: **conditional on funding (F-02)** · Executed: pass · Effective: pass · Observable: pass · Settled: pass · Repeatable: bounded history, same-year guards
- **Verdict: functional (source-verified; runtime not re-probed); non-strawberry profiles cannot reach bearing inside the 365-day horizon (F-01)**
- Open issues: F-01 (bearing ages exceed horizon), F-02 (funding), F-08 (ignoredArgs/schema mismatch), F-09 (description drift on invalid scores).

## Post-remediation status (2026-12-31)

F-01, F-02, F-08 and F-09 are implemented and verified. Harvest and yield paths are functional: frost refusal exposes no `ignoredArgs`, the advisory-yield description matches `PRECONDITION_FAILED`, a multi-year `runHorizonDays` reaches apple bearing, and a partial-area block is fundable on a standard opening.
