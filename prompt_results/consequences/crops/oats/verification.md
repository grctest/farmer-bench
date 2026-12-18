# Verification — oats

This file records what was checked, how, and what was **not** run. No runtime
probe was authorized for this audit.

## Identity and repository state

- Run identity: seed `1`, ruleset `standard`, canonical opening, observability
  `full`, livestock detail `herd`, perturbation `baseline`, difficulty
  `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary
  claims), `realism_v1` for cool-site / wet-harvest seams.
- Repository: `/workspace/farmer-bench`, `HEAD = 4c62961e3`, working tree
  **dirty** (many modified/deleted reference files). All source claims describe
  the working tree as read, not `HEAD`.
- Evidence classes used: source-verified, committed-artifact, historical.
  **Runtime-probed: none.**

## Evidence base read

- Root: `README.md`, `CHANGELOG.md`.
- `lat.md/` (top-level, non-test): `crops.md`, `crop-operations.md`,
  `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `scoring.md`,
  `finance-night.md`, `invariants.md`, `persistence.md`, `state-model.md`,
  `weather.md`, `environmental-systems.md`, `scheduler.md`.
- Not read in full (documented coverage limit, no oats consequence path):
  `web-client.md`, `operator-dashboard.md`, livestock/flower/apiary docs and
  the remaining UI/enterprise docs.
- Source: `catalog/data/crops/oats.json`, `catalog/data/grain-handling.json`,
  `catalog/data/products/seed.json`, and the modules traced in the gate files
  under `src/farmbench/{catalog,engine,tools}/**` (named per claim).

## Explicit non-re-probed statement

The following were **not** executed: `bun test`, any unit/property/golden test,
typecheck (`tsc --noEmit`), lint (`biome`), `lat check`, the full check chain,
any dispatcher probe, any model provider, any 365/730-day run. There is no
`runtime-probed` claim anywhere in this folder, and the optional fixed-seed
public-dispatcher probe was not authorized.

## Source-derived arithmetic checks

| Check | Result | Evidence |
|---|---|---|
| Oats seeds/ac at 2.5 bu/ac | `2.5 × 32 × 15,500 = 1,240,000` | `seed-populations.ts:89-98,203-221`; `units.ts:29-37` |
| Final stand | `1,240,000 × 0.85 = 1,054,000` | `oats.json`; `timing-curves.ts:497-503` |
| Population band acceptance | 1,240,000 inside 500,000–1,800,000 | `seed-populations.ts:137-141` |
| Oats mycotoxin coefficient | `0.02 × min(1.25, 15/13) × min(1.6, 50/32) ≈ 0.0361` (corn 0.02) | `drying.ts:1301-1321` |
| Wet-bin spoilage, 24 h | `1 − 0.999^24 ≈ 2.37%` of bushels | `drying.ts:530-557,636-640` |
| Storage-sensitive grade ageing | US No. 2 at 40 real days (60 effective), No. 3 at 80, sample at 160 | `crop-quality.ts:2838-2878`; `drying.ts:726-757` |
| Drying-fee divergence, 1,000 bu at 15% | `sell_spot` 8,000 ¢ vs `settle_elevator` 16,000 ¢ | `markets-tool-sell-spot.ts:531-556`; `logistics.ts:1654-1663`; `elevator.ts:206-245` |
| Drying-fee divergence at 16% | 8,000 ¢ vs 24,000 ¢ | same |
| Mycotoxin at 13.5% / 120 h / 20 °C | floor 14 → 0; floor 13 → `0.5 × 10 × 120 × 0.0361 ≈ 21.6` | `drying.ts:1355` |
| Aeration equilibrium at 15 °C, 80% RH | `4 + 14.4 + 0.1 = 18.5%` | `drying.ts:1191-1206` |
| Aeration 24 h from 16% toward 13% | `13 + 3 × e^−2.4 ≈ 13.27%` | `drying.ts:1208-1228,2138-2283` |

These are source-derived estimates, not runtime results.

## Replay and year-boundary assertions

| Assertion | Status | Basis |
|---|---|---|
| Day-365 rollover is calendar-only, with no stand/lot/ledger reset | Source-verified | `clock.ts:99-131` |
| Failed stand, seedbank, pathogen history, lot condition and debts persist by ordinal | Source-verified structure; **not replayed** | `market-system.ts:215-262`; `crop-quality.ts:1722-1749`; `finance-night.md` |
| Seed posts once per order (`seedSettled`, consumed work-order ids) | Source-verified | `scheduler/index.ts:1440-1504`; `input-market.ts:1489-1548` |
| Harvest mints one grain lot and at most one straw lot per order | Source-verified | `crop-completion-harvest.ts:1407-1408,574-585` |
| Drying batch fuel/fee posts once per batch key | Source-verified | `drying.ts#dryerBatchOnceKey` |
| Ledger cash equals `finance.cashCents` at every validated tick | Source-verified rule | `lat.md/invariants.md:15` |
| Same-seed replay reproduces byte-identical state | **Not verified** (no probe) | canonical hashing documented in `lat.md/persistence.md` |
| A second season terminates without harness faults | **Not verified** (no probe) | Gate 10 |

## What would need a probe

To close the remaining gaps an authorized, fixed-seed public-dispatcher probe
would need to: plant oats at 2.5 bu/ac and replant after a forced failed stand;
harvest wet and bin it without aeration for several days; sell one lot via
`sell_spot` and an identical lot via `settle_elevator`; aerate a wet lot and a
dry lot with humid air; and run two full seasons to day 730. Exact calls,
seed and output hashes would have to be recorded here. That probe was **not**
authorized and was not run.
