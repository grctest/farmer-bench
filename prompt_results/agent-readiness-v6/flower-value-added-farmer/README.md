# Flower value-added farmer — agent-readiness audit (v6 re-audit)

Source-verified audit of the current `src/farmbench` tree. The persona is a postharvest/value-added flower farmer who harvests cut stems as raw lots, batches them into bouquets/wreaths/dried flowers, tracks dated shelf life and one-time spoilage, and sells finished goods through direct/specialty outlets over one 365-day season.

## Audit header (applies to every document and evidence matrix in this folder)

- **Seed**: `--seed 1` (recorded example; **no fixed-seed dispatcher probe was run** — runtime behaviour was not re-probed).
- **Ruleset id**: `realism_v1` — `src/farmbench/engine/run-config.ts#resolveRunConfig` returns `rulesetId: 'realism_v1'` (source-verified).
- **Opening scenario / state**: `src/farmbench/engine/scenario.ts#buildStartingState`; `STARTING_CASH_CENTS = 10_000_000`; 40-acre base field with two opening zones; opening machinery fleet, structures and herds; no apiary.
- **Active domains from the opening state**: `farm`, `livestock`, `machinery`, `storage` — derived by `src/farmbench/engine/active-domains.ts#activeDomains` (source-verified).
- **Horizon**: 365 days, 4 phases/day, 1,460 ticks — `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`, `#TICKS_PER_CROP_YEAR` (source-verified).
- **Evidence classes used**: `[source-verified]` (current code/docs), `[committed-artifact]` (dated committed files, not proof of today's behaviour), `[historical]` (prior-report lead only), `[not re-probed]` (runtime behaviour not re-checked).
- **No tests, no live model provider, no dispatcher probe, no source modifications** were performed (operator constraint).

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional (source-verified).** The stem → graded/bunch raw lot → processing line → `processed_bouquet`/`processed_wreath`/`processed_dried_flowers` lot → `sell_product`/`sell_direct` → ledger/NAV chain is wired through real callers. Material defects remain (dead flowering-heat grade branch, unrecoverable line capital via a dead enabling tool, chain-audit production duty that can never be "complete", provenance that loses the raw stem lot after full consumption, and a missing explicit finished-good gate on `sell_spot`).
- **Economic viability: Conditionally viable, not runtime-probed (source-derived arithmetic).** Bouquet margins are positive at the provisional register price for florist_a/b/c grades; wreath and dried-flower margins are thin or negative at full harvest book value and only become positive once `flowerCutHoursValueFactor` haircuts the raw lot. Daily capacity (bouquet 160 kg/day ≈ 441 bunches/day) and cooler capacity (2,400 bunches) bound the enterprise to a small plot. No absolute impossibility was proven; no seed-1 profitability is claimed.
- **Runtime outcome: Not verifiable from this audit** — no dispatcher probe, no season run.

## Documents

1. [Stage 1 — Orientation](stage-1-orientation.md)
2. [Stage 2 — Raw stem supply](stage-2-raw-stem-supply.md)
3. [Stage 3 — Capital lines](stage-3-capital-lines.md)
4. [Stage 4 — Bouquet/wreath/dry batching](stage-4-batching.md)
5. [Stage 5 — Shelf life and packaging](stage-5-shelf-life-packaging.md)
6. [Stage 6 — Value-added sales](stage-6-value-added-sales.md)
7. [Stage 7 — Spoilage and lineage](stage-7-spoilage-lineage.md)
8. [Stage 8 — Profit and repeatability](stage-8-profit-repeatability.md)
9. [Findings and fixes](findings-and-fixes.md)
10. [Verification](verification.md)

## Finding summary

| Severity | Count | IDs |
|---|---:|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 6 | VA-06, VA-07, AUD-02, VA-08, VA-09, VA-10 |
| Low | 2 | VA-11, VA-12 |

## Resolved since prior audit (do not re-report as open)

- **VA-05** — `getLotProvenance` resolves `processedFromLotId` to the raw `bunch` lot with `sourceLotId`/`traceabilityLotId` at `src/farmbench/tools/registry/quotes.ts#getLotProvenance` (lines 628–659) `[source-verified]`. A *new*, narrower observability edge case (full raw-lot consumption) is reported as VA-10, not as a re-opening of VA-05.
- **AUD-03** — `buyerStandingBlock` runs before pricing in `sellFinishedGoodLot` (`markets.ts` lines 176–177) and in `sell_direct` (`market-channels.ts` lines 490–501) `[source-verified]`.
- **VA-04 (packaging)** — now resolved past the "tool passes four args" state: `src/farmbench/tools/registry/value-added-processing.ts#process_value_added_batch` reads `input['packaged']` and passes it as the fifth argument (lines 131–138); `src/farmbench/tools/input-schema-fallbacks.ts#VALUE_ADDED_HANDLER_ARG_KEYS` declares `process_value_added_batch: ['packaged']` (line 240); the engine writes `packagingState` and applies a +7-day shelf-life bonus and per-kg cost (`value-added-processing.ts` lines 1025–1027, 1074–1080) and `get_value_added_status` publishes it (lines 190–208) `[source-verified]`. Not reported as an open finding.
- **Shelf-life rule and NAV line** — `PROCESSING_LINES[].shelfLifeDays`, `SHELF_LIFE_SPOILAGE_SHARE`, `advanceProcessingNight`, `valueAddedAlerts` and the inventory NAV bucket are live `[source-verified]`; the sale-gate gap that remains is VA-07.
