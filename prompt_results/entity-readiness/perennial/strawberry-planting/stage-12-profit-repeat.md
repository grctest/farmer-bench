# Stage 12 — Profit, invariants and repeatability

**Result: not verifiable (provisional; source-derived only).** Evidence: **source-verified** + **source-derived arithmetic**, **committed-artifact** for provenance rows. No runtime probe, no test, no fixed-seed dispatcher run. Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon — declared only.

## Source-derived 365-day reconciliation (not a run)

On canonical `F-001` (40 ac), `open_center` training, seed `1` framing:

| Step | Tool | Source-derived quantity |
|---|---|---|
| Establish | `establish_perennial_block` | cash −24,000,000¢; structure `PERENNIAL-F-001` resale 24,000,000¢ at condition 100. |
| Prune (day 340–60) | `prune_perennial_block` | cash −480,000¢; removes the ×0.85 unpruned penalty. |
| Thin (day 90–150) | `thin_perennial_fruit` | cash −720,000¢; load set to 75 (target), no overload penalty. |
| Harvest (age 1, after established day) | `harvest_perennial_block` | `qualityFactor = 0.25 + 1/1.5 = 0.917` before health/noise (clamp 0.6–1.2); qty ≈40×14,000×0.90 = 504,000 lb; grade US No. 1 if factor ≥0.85; provisional haircut ×0.5 → value ≈27,720,000¢ (US No. 2 ≈23,562,000¢). |
| Sale | `sell_perennial_fruit` | cash +lot value once; lot consumed; provisional provenance returned. |
| NAV | `computeNav` | structure basis 24,000,000¢ net of condition write-down; inventory lot until sale. |
| Removal | `remove_perennial_block` | cash +`structure.resaleValueCents` (less 0 if not established+harvested same year); structure removed; history row kept. |

Care cost total 1,200,000¢. Net in-year cash from establishment + care + sale ≈ +2,520,000¢ (US No. 1, q≈0.90) or ≈ −1,638,000¢ (US No. 2). **These are recomputations from published constants, not run results**; they show the in-year outcome is marginal and grade/noise-sensitive. No profitability claim is made — the prompt forbids a runtime probe and the yield/price are explicitly provisional.

## Multi-year persistence (source-verified, not re-probed)

- `establishedYearIndex`/`establishedDay` set once (`perennial-blocks.ts:452–453`); age = `yearIndex − establishedYearIndex + 1` (980, 1475, 1552).
- `yieldHistory` is bounded to `MAX_BLOCK_YIELD_HISTORY = 4` (261, 684); skipped years are backfilled (916–959, 1045–1049); advisory observations never enter the biennial mean (1497–1505).
- `lastPruneSeasonStartYear` persists across the New Year (62–70, 377–395) and preserves the once-per-season guard through rollover.
- Field-level `lastPerennialHarvestYearIndex` / `lastPerennialRemovalYearIndex` (78–90) survive block removal, preventing same-year re-harvest/re-establish (418–423, 977–979).
- `assertStateInvariants` → `invariants-extra.ts:530–547` validates each block; `assertLedgerBalanced` guards every posting; `assertHarvestSummaryState` is unrelated to fruit lots (grain/flower cut summaries).

## Invariant and scoring coverage

- NAV counts the structure (`scoring.ts#collectRawSums` 790–796) and the fruit lot as inventory (771–774) until sale; no double count with `perennialStandValueCents` (block fields have no annual `CropStand`).
- `scoreFarmRun` returns both holding and forced-liquidation bases; `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` (scoring.ts:1057) applies to the structure bucket, and `terminalSettlementPayout` posts only on the forced basis.
- `FAST_BEARING_PERENNIAL_PROVISIONAL` is a registered provisional/source/calibration/tracking row (`catalog/provisional.ts:892`, `source-register.ts:1424`), so no settlement path promotes the estimate to a calibrated quote.

## Findings affecting this stage

- **PS-01 (High):** `get_perennial_status`/`perennialPaybackAlerts` publish gross catalog realizable value and suppress the provisional payback alert, so the agent's in-year economic decision is materially misled (≈2.2× overstatement on 40 ac). Source-derived only — see [findings-and-fixes.md](findings-and-fixes.md#ps-01-high).
- **PS-02 (Medium):** NAV-basis vs salvage-basis reconciliation is not projected before removal.
- No fixed-seed economics lane exists for strawberry; adding one is **not** a code fix but would require a sanctioned runtime harness, which the operator forbids in this audit. Economic viability remains **not established** and is not inferred from one seed.

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed / Reachable / Executed / Effective / Observable / Settled | ✓ | All loop actions are registered, dispatched, state-mutating, observable and balanced (stages 1–11). |
| Repeatable (technical) | ✓ | Age, history, care stamps and field-level markers persist across ticks and years. |
| Economical | ✗ / not verifiable | Provisional yield/price, overstated status readout, no run executed; no profit claim. |

## Resolved since prior audit

ST-F1/F2 (score clamp, no-age description/resale credit), ST-F3 (provisional tag to sale + disclosure), ST-F4 (`crop_id` alias, owner-hour disclosure, frost coverage) are confirmed resolved in current source and are not re-reported. See [findings-and-fixes.md — Resolved since prior audit](findings-and-fixes.md#resolved-since-prior-audit).
