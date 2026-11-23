# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year shows the storage-quality value actually landing in cash, receivables, NAV or buyer standing, or whether the mechanic is cosmetic. Source tracing shows the value is real: nightly shrink reduces `valueCents` (NAV) and posts a ledger entry, the regraded grade reaches the quote and cash at sale, buyer standing updates on settlement, and the committed reference year is profitable. What is missing is *scenario-specific evidence* — nothing publishes a storage-aging-vs-control NAV delta, so the contribution of this edge cannot be measured even though the plumbing works.

## What works

- Cash settlement is real and balanced: `sellSpotLot` (`markets.ts:376-502`) debits `cash` or `receivables`, credits `crop_sales`, reduces the exact lot, and posts via `postLedgerEntry` (`:419-501`); deferred sales settle receivables later through `settleDueCollections` ([[lat.md/marketing-channels#Forward contracts and collections]]). The probe confirmed `settle_elevator` is exposed in the dispatcher on seed 1.
- NAV reflects inventory write-downs: `scoring.ts:330-332` sums `lot.valueCents` into the inventory bucket, in both holding and forced-liquidation bases (`:406,441,645`; [[lat.md/scoring#NAV and outcomes]]). `advanceStoredCropQuality` and the market night-shrink both reduce `valueCents`, so aging is not cosmetic to the score.
- Buyer standing is updated at settlement: `recordSaleReputation` (`reputation.ts:154-161`) adjusts the elevator counterparty score, and `reputationPriceMultiplier` (`:61`) feeds it into future quotes and `settledLotPriceCents` counterparty terms (`market-sale-paths.ts:123-135`); `settle_elevator` passes `counterpartyScore` and delivery-miss penalties (`logistics.ts:761-762`).
- Phase clock and scoring are deterministic: 4 phases × 365 days = 1460 ticks (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), dual-basis `scoreFarmRun`, standard ruleset separation ([[lat.md/simulation#Phase clock]], [[lat.md/architecture#Rulesets and comparability]]). The committed `docs/reference/scripted-year-baseline.json` records the fixed-seed result (seed 1 +$4,359.67; all three profitable).
- Caller-price rejection protects the evidence: no caller mark can mint cash through the sale path (`markets.ts:185-194`, `markets-specialty.ts:735,776-779`), so NAV movement from a sale reflects the engine quote on the regraded lot.

## What is broken or missing for an AI agent

- **No storage-specific NAV/reputation delta is published.** There is no counterfactual artifact asserting that a stored-and-timing-aware run beats a sell-immediately run on `inventory`, `crop_sales`, or `reputation` buckets; the reference year's +$4,359.67 cannot be attributed to the storage edge (Stage 7). Validity gates check reproducibility, not this mechanic's contribution ([[lat.md/validity#Publication gates]], [[lat.md/validity-evidence#Baselines]]).
- **Reputation evidence is coarse.** `recordSaleReputation` grants a flat 1–2 points by revenue band (`reputation.ts:159`), so a higher-grade, higher-price sale is only accidentally visible in standing; there is no `qualityAdjusted` standing field to audit.
- **Probe limits the runtime proof.** The single seed-1 probe could create a run/session and list tools but could not produce, age and sell a graded grain lot in the available window; the environment is intermittently EIO-flaky per the brief. All settlement claims here are therefore source-verified plus artifact-backed, not a fresh end-to-end cash trace (see folder README).
- **Docs drift on profitability.** `validity-evidence.md:11` still says the script is profitable on only one of three seeds while the artifact shows all three profitable; evidence readers cannot rely on the prose.

## How to fix

1. Add a `stored_quality_response` lifecycle scenario/driver that records opening/terminal inventory, `crop_sales`, cash, receivables and buyer-reputation buckets for a storage-aware arm versus a control, and commit its band next to `scripted-year-baseline.json`.
2. Make `recordSaleReputation` publish the grade/quality signal it used, and add a validity check that a premium-grade sale improves standing more than a sample-grade sale of equal bushels.
3. Reconcile `validity-evidence.md:11` with the committed artifact and enforce a published profitability floor that the timing-aware scenario must clear ([[lat.md/validity#Calibration and performance]]).
4. Once runtime probes are stable, re-run the full seed-1 season through `createRun → createSession → invokeTool` and capture the actual cash/NAV/reputation deltas; do not treat this run's tool-list probe as an end-to-end settlement proof.

## Evidence

Source-verified + committed artifact: `markets.ts:376-502`; `scoring.ts:330-332,406,441,645`; `reputation.ts:61,154-161`; `market-sale-paths.ts:123-135`; `logistics.ts:761-762`; `clock.ts#PHASE_WINDOWS`; `docs/reference/scripted-year-baseline.json`; `lat.md/validity-evidence.md:11`. Probe: seed-1 session created, 395 tools, `navCents = 21,166,000`, `settle_elevator`/`manage_storage` exposed; no graded grain on day 1; see folder README for the real probe outcome and flakiness caveat.
