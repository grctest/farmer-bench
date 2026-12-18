# 64 - The flower-holiday-demand farmer

Audit of the holiday-pulse lens for FarmBench: **seeded seasonal price pulses create holiday flower demand spikes, but daily capacity and perishability decide realized proceeds and unsold inventory.**

Scenario folder: `prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/`
Prompt: `prompts/sales-prompts/64-flower-holiday-demand-farmer.md`
Opening state: canonical standard opening (`buildStartingState(loadCatalogBundle())`), fixed seeds `'1'` (primary) and `'2'` (direction check).

## Verdict

**Partial - the flower sale path works, but the holiday-demand mechanic does not exist as a demand mechanic and its upside cannot be realized.**

- The seeded evening close is deterministic and mean-reverting, and the flower quote is stepped by the live market system (`stepMarketPrices` from `createMarketSystem`). **Works.**
- The flower base price is catalog-backed (650c/bunch, `estimate/low`) with a live catalog provenance row. **Works.** Peak days and volatility are still code literals.
- The "holiday pulse" is only the generic 4% pre-harvest / 10% harvest Gaussian applied to every crop. For `cut_flowers` both peak days (45 and 250) fall **outside** its June-September cut windows (days 93-204), and the seeded path at day 45 ranks 130th of 365 under seed 1. There is no holiday calendar, no holiday demand multiplier, and the `settle_florist_demand` cap has no day input at all. The prompt-64 counterfactual lane is a **corn** lot priced at a **corn** market seam. **Advisory-only.**
- A price spike cannot be captured: settlement is capped at the lot's book value. With a 650c book, market closes of 300 / 650 / 1000 cents settle at 327 / 650 / 650. **High-severity design gap.**
- `settle_florist_demand` debits bunch quantity but not `valueCents`; the leftover lot is stamped cull while keeping its full pre-sale value, so cash proceeds are added on top of an undiminished inventory asset. **Mint defect.**
- A held flower bunch lot in the first four saleable lots makes `buildObservation` throw `NON_BUSHEL_LOT`. **High-severity runtime defect.**

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works (flower lot crashes the sales slice - F-01) |
| 2 Seeded daily path | [stage-2-seeded-daily-path.md](stage-2-seeded-daily-path.md) | works |
| 3 Holiday pulse | [stage-3-holiday-pulse.md](stage-3-holiday-pulse.md) | advisory-only (F-03) |
| 4 Price profile state | [stage-4-price-profile-state.md](stage-4-price-profile-state.md) | works (F-09 provenance gap) |
| 5 Daily capacity | [stage-5-daily-capacity.md](stage-5-daily-capacity.md) | works on `sell_direct`; not applied to the demand path (F-05) |
| 6 Unsold perishability | [stage-6-unsold-perishability.md](stage-6-unsold-perishability.md) | mint defect (F-06) |
| 7 Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | works (F-10 minor) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | mint defect (F-02, F-04) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - 13 findings ranked High / Medium-High / Medium / Low, each with a file/symbol pair and its live-caller chain or a fixed-seed probe result.

## Probe

```sh
# from /workspace/farmer-bench
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/probes/probe-64-flower-holiday.ts
```

- Script: `probes/probe-64-flower-holiday.ts`
- Captured output: `probes/probe-64-flower-holiday.seed1.out`
- Fixed seeds: `'1'` primary, `'2'` direction check, both literal in the probe (the CLI has no `--seed` flag for this path).
- No test suite was run. The probe imports the engine directly and exercises only the helpers named in the audit prompt.

## Evidence labels

**source-verified** (file/symbol with live-caller chain), **runtime-probed** (fixed-seed probe output above), **committed-artifact** (catalog JSON / committed constants), **historical** (previous audit prose, never credited on its own).
