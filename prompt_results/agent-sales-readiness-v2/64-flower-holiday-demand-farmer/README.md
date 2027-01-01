# The flower-holiday-demand farmer — agentic readiness audit

Audit of `prompts/sales-prompts/64-flower-holiday-demand-farmer.md` against the
current tree (2026-12-30). Every claim below is either `source-verified` (file /
symbol / caller-chain) or `runtime-probed` (fixed-seed dispatcher/helper probe).
No live model provider was called.

## Overall verdict

**Implemented and verified — every defect this lens flagged is fixed.** The
pre-fix audit (2026-12-30) found critical failures in the holiday pulse, the
`flower_cull` outlet and partial demand settlement; the 2026-12-31
implementation pass closed all of them and added regression tests and a
fixed-seed full-year probe. The original pre-fix finding text and evidence are
preserved in [findings-and-fixes.md](findings-and-fixes.md) and each stage
document.

Outcomes after the fixes:

- the seeded "holiday demand pulse" is a 10% seasonal pulse centred on run day
  126 (4 July), inside the June–September cut window, and now carries the
  strongest seeded closes (seed 1 best in-window close 750 at day 121);
- the dedicated `flower_cull` buyer accepts a `cull` bunch lot at its published
  −60% quote instead of returning `UNSOUND_LOT`;
- a partial `settle_florist_demand` keeps the leftover lot's grade, scales its
  `valueCents` proportionally, and only culls the remainder once the annual
  demand headroom is exhausted;
- flower decay writes the grade haircut into book value, and the flower price
  profile (peak days, pulse shape, volatility) is read from the catalog.

Stage outcomes (post-fix):

| # | Stage | Outcome | Evidence |
|---|---|---|---|
| 1 | Orientation | `works` | `runtime-probed` + `source-verified` |
| 2 | Seeded daily path | `works` | `runtime-probed` |
| 3 | Holiday pulse | `works` | `runtime-probed` + `source-verified` |
| 4 | Price profile state | `works` (catalog-backed peaks, pulse shape, volatility) | `runtime-probed` + `source-verified` |
| 5 | Daily capacity | `works` (crop-filtered readout fixed; annual demand headroom documented) | `runtime-probed` |
| 6 | Unsold perishability | `works` (decay write-down, cull outlet live) | `runtime-probed` |
| 7 | Caller-price rejection | `works` | `runtime-probed` |
| 8 | Settlement and evidence | `works` (full-year integration probe added) | `runtime-probed` |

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

Post-fix re-run (2026-12-31, seed 1) of the same two-run diff: cash +97,450,
receivables 0, NAV −50, buyer standing +4 (the direct sale now earns the
on-time credit), inventory 150 `florist_a` bunches at `valueCents` 97,500 —
`identical: true` for honest vs forged. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status).

## Scope guardrails

Farm life and succession are out of scope. Crop yield agronomy, general market
reports and livestock are not audited except where they directly gate a flower
sale. The flower-specific wiring gaps are recorded as findings against the
nearest verified owner rather than invented symbols.
