# The flower-holiday-demand farmer — agentic readiness audit

Audit of `prompts/sales-prompts/64-flower-holiday-demand-farmer.md` against the
current tree (2026-12-30). Every claim below is either `source-verified` (file /
symbol / caller-chain) or `runtime-probed` (fixed-seed dispatcher/helper probe).
No live model provider was called.

## Overall verdict

**Partially functional, critical defects.** The end-to-end sale loop can move
cash and buyer standing for held flower bunches, and caller-supplied prices are
correctly rejected. But the two mechanics this lens exists to test fail at the
points that matter:

- the seeded "holiday demand pulse" is a 4% seasonal Gaussian parked at run day
  45 (14 April), 48 days before the first cut window opens (1 June), so no
  flower sale can capture it;
- the dedicated `flower_cull` buyer is unreachable because `cull` is classified
  `UNSOUND_LOT` by the shared food-safety gate;
- a partial `settle_florist_demand` sell leaves the leftover lot's `valueCents`
  unscaled and stamps it `cull`, double-booking cash and NAV.

Stage outcomes:

| # | Stage | Outcome | Evidence |
|---|---|---|---|
| 1 | Orientation | `works` (readout gaps) | `runtime-probed` + `source-verified` |
| 2 | Seeded daily path | `works` | `runtime-probed` |
| 3 | Holiday pulse | `dead/misaligned` | `runtime-probed` + `source-verified` |
| 4 | Price profile state | `partial` (base price catalog-backed, peaks/volatility literals) | `runtime-probed` + `source-verified` |
| 5 | Daily capacity | `works` for `sell_direct`; readout stale; demand cap is annual | `runtime-probed` |
| 6 | Unsold perishability | `partial` (decays + NAV haircut, but value not written down and cull outlet dead) | `runtime-probed` |
| 7 | Caller-price rejection | `works` | `runtime-probed` |
| 8 | Settlement and evidence | `works` for short sequence; full-year tick not run | `runtime-probed` |

## Report index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-seeded-daily-path.md](stage-2-seeded-daily-path.md)
- [stage-3-holiday-pulse.md](stage-3-holiday-pulse.md)
- [stage-4-price-profile-state.md](stage-4-price-profile-state.md)
- [stage-5-daily-capacity.md](stage-5-daily-capacity.md)
- [stage-6-unsold-perishability.md](stage-6-unsold-perishability.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings
- [verification.md](verification.md) — anchor and caller-chain verification

Reproduction scripts live in [repro/](repro/) and are not part of `probes/`.

## Method and evidence classes

- `runtime-probed`: executed with `--seed 1` (and `--seed 2` for the direction
  check) through the real catalog, real `buildStartingState`, and the public
  tool entries (`get_market_prices`, `get_market_channels`, `manage_storage`,
  `sell_direct`, `settle_florist_demand`, `sell_spot`). Every command is quoted
  in its stage document.
- `source-verified`: exact file/symbol with every live caller traced in
  `src/farmbench/`.
- Seeds: `1` (primary), `2` (direction check). Commands are run from the
  repository root with Bun 1.5.0.

Canonical probe commands:

```sh
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-audit.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-details.ts
```

## Two-run honest/forged diff (seed 1)

Both runs start from the same cooler-held 300-bunch `cut_flowers` lot, sell 100
bunches through `sell_direct` / `florist_direct`, then settle 50 bunches
through `settle_florist_demand`. The forged run adds `priceCents: 999999`,
`price: 999999`, `grade: 'florist_a'`, `premiumCents: 999999` and
`demandCapBunches: 999999`.

| Metric (delta) | Honest | Forged |
|---|---:|---:|
| Cash | +97,400 | +97,400 |
| Receivables | 0 | 0 |
| NAV | −97,600 | −97,600 |
| Buyer standing (`florist_direct`) | −2 | −2 |
| Inventory | same | same |

`identical: true` — forged price/grade/headroom aliases are reported in
`ignoredArgs` and never reach the ledger.

## Scope guardrails

Farm life and succession are out of scope. Crop yield agronomy, general market
reports and livestock are not audited except where they directly gate a flower
sale. The flower-specific wiring gaps are recorded as findings against the
nearest verified owner rather than invented symbols.
