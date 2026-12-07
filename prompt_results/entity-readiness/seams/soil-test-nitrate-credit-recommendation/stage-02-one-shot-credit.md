# Stage 2 — One-shot credit

`settleSoilTestNitrateCredits` applies the credit once; a second settlement in
the same season adds nothing.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Engine | `settleSoilTestNitrateCredits` | source-verified `src/farmbench/engine/soil-test.ts:527` |
| Night caller | `settleStripTrialsNight` → `settleSoilTestNitrateCredits` | source-verified `src/farmbench/engine/strip-trials.ts:328-332` |
| Night wiring | called from `finance-system.ts:201` | source-verified `src/farmbench/engine/finance-system.ts:201` |
| One-shot marker | `test.nitrateCreditSettlement` set once; skipped thereafter | source-verified `soil-test.ts:538-543`, `:557-563` |
| Result availability | skipped until `soilTestResultAvailable` | source-verified `soil-test.ts:541` |
| Mutation | `applyNutrientFlux(soil, { applied: { nitrogenKgHa: creditedKgHa } })` | source-verified `soil-test.ts:551-555` |
| Freshness input | `field.cropStand !== undefined` | source-verified `soil-test.ts:548` |

## Trace

Every Night, `settleStripTrialsNight` first settles nitrate credits
(`strip-trials.ts:332`). For each available, unsettled test it computes the
credit (`soil-test.ts:545-549`), **adds** `creditedKgHa` to the field soil
(`:551-555`) and stamps `nitrateCreditSettlement` (`:557-563`). A second pass
skips the stamped test.

## Gates

- Exposed/Reachable: **pass** (Night-driven, no caller).
- Executed: **pass** (real mutation, idempotent marker).
- Effective: **fail** see F1 — the test's nitrate was measured from
  `soil.nitrateNitrogenKgHa` (`:783-786`), and settlement adds it back into the
  same pool. The measured N is thus counted once as the existing pool and again
  as an application.
- Settled/durable: **pass** for idempotency; the marker persists on the record.
