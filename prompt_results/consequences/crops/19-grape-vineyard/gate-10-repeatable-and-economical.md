# Gate 10 — Repeatable and economical

Verdict: **Not functional economically inside the scored horizon; technically partial** (no harness fault is derivable from source, but a new vineyard cannot bear or repay inside 365/730 days and cannot be afforded at the canonical opening).

Evidence: source-verified (no probe).

## Trace tuple

| Field | Value |
|---|---|
| Public tools | `get_perennial_profiles`, `get_perennial_status`, `establish_perennial_block`, care/harvest/sale/removal tools. |
| Engine symbols | `PERENNIAL_RUN_HORIZON_YEARS = 1` (110), `harvestBlock` age gate (980-981), `perennialBlockView.bearsWithinHorizon` (1557), `get_perennial_profiles.noMonetizationPath` (registry:589), `get_perennial_status.paybackBeyondHorizon` (669-689). |
| Scheduler / Night caller | Night frost stamp and monthly structure wear are the only automatic perennial paths; no Night path monetises a block. |
| Persisted state | Block, structure, history, liens, ledger across multi-year rollover. |
| Observation / alert | Horizon/payback warnings before commitment. |
| Recovery / buyer / disposal | Care/sale/removal bounded; no free value. |
| Ledger / NAV | One posting per mutation; NAV from structures + inventory. |
| Evidence class | source-verified. |

## Repeatability

- There is no source-derived harness fault in the perennial path: all handlers are pure state transformers returning replacement `FarmState`; `dry_run` previews via `structuredClone` (`dry-run.ts:34-56`) without committing; guards reject duplicates before postings; `postLedgerEntry` throws only on unbalanced/closed-ledger input, which perennial callers cannot produce.
- Multi-year rollover preserves all seams (gate 05): care stamps are season-keyed, history bounded at 4, age derived, condition decays monthly, unharvested block remains a NAV asset.
- Seed variation is noise-only: `uniform(seed,'agronomy.yield_noise',day,phase,0)` (`rng.ts:99-107`) scales the factor by 0.97–1.0; seeds 2/3 cannot change bearing age, grade thresholds, windows or settlement counts. No runtime probe was run, so seed-2/3 execution is not claimed.

## Economy: impossibility proof (source-derived)

- `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1`. A 365-day run is year 0; a 730-day run is year 1. `harvestBlock` computes `age = yearIndex − establishedYearIndex + 1` and rejects `age < 3` with `NOT_BEARING`. A block established year 0 first bears in year 2 (day 731+), so **no grape lot exists in 365 or 730 days**. The prompt's 730-day multi-year advice is insufficient for grape; ~1,095 days are needed.
- Acre economics at bearing (year 2), 1 acre, open_center, clean care, seed noise n≈0.5: factor ≈ 0.903 → quantity ≈ 7,224 lb → value ≈ 577,920¢/acre at 80¢/lb. Published realizable value at full bearing (`get_perennial_profiles`) is 8,000 × 80 = 640,000¢/acre. Establishment is 2,200,000¢/acre (cost factor 1.0; `spur_pruned` 0.92 → 2,024,000¢; `pergola` 1.18 → 2,596,000¢). Simple payback is >3 bearing years even before care (28,000¢ prune + 26,000¢ thin = 54,000¢/acre/year) and land/tax costs.
- **Canonical opening blocker:** 40-acre `F-001` establishment costs 88,000,000¢ against 10,000,000¢ cash + 5,000,000¢ line; all difficulty tiers cap starting capital at 10,000,000¢ (`run-modes/modes.json`). Every `establish_perennial_block` on the opening field returns `INSUFFICIENT_FUNDS` (`perennial-blocks.ts:435-438`). The block therefore cannot even be created in a standard run without an external funding path or a smaller field — no public tool creates one.
- **Disclosure is honest:** `get_perennial_profiles` sets `noMonetizationPath:true`, `inHorizonSaleOutlet:null`, bearing age 3; `get_perennial_status` sets `paybackBeyondHorizon:true` with a warning; `perennialBlockView` sets `bearsWithinHorizon:false`, `nextHarvestYearIndex = establishedYear + 2`. P3's horizon warning works. There is no hidden bearing/yield override: no caller can pass a bearing age, lot grade or base yield (`harvestBlock` takes only `fieldId`, `clock`, `seed`).
- **Support vs economics:** technical support for the *consequences* of neglect is partial (gates 01–08 have named gaps), but even a fully functional consequence system would not make a new vineyard economical inside the horizon. These must be reported separately, as done here.

## Regressions

- **Positive:** pre-commitment `get_perennial_profiles`/`get_perennial_status` on a juvenile grape block → horizon warning, `bearsWithinHorizon:false`, no fake in-year sale; a funded 1-acre bearing block with timely care → one lot and one sale at published grade, no free value.
- **Negative:** 365/730-day run with an established vineyard → every `harvest_perennial_block` → `NOT_BEARING`, no lot, no grape cash; canonical opening `establish_perennial_block` → `INSUFFICIENT_FUNDS` with unchanged state. A multi-year (≥1,095-day) run reaches a bearing lot but establishment is still unrecovered at the scored horizon.
