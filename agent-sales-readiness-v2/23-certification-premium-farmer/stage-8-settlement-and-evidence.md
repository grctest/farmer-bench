# Stage 8 — Settlement and evidence

The agent needs a fixed-seed 365-day year showing the certification premium in cash, receivables, NAV or buyer standing. **Partly works:** a certification sale mechanic scenario exists in the committed artifact, but no counterfactual isolates the premium and the audit-failure arm is missing.

## What works

- `docs/reference/scripted-year-baseline.json:176-208` records a `certification_welfare_sale` seed-1 scenario with `apply_certification` + `get_welfare_report` + `sell_spot` tool codes, `targetAccount:'cash'`, `targetValueFlowCents:50000`, `ledgerBalanced:true` and a published hash. The full-year attempts (`:14-44`) show seed 1 −470,673 (`profitable:false`) and seeds 2/3 +883,993/+1,511,275. [[lat.md/validity-evidence#Baselines]]
- Premium cash flows are real through `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:284,436`), `sell_direct` (`market-channels.ts:559,676`) and `sellLivestockProduct` (`registry-livestock-sales.ts:452,704-710`); NAV includes inventory value via `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- The 4-phase/365-day clock (1460 ticks) is intact (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **F-05:** the mechanic scenario applies a certificate and calls `get_welfare_report` but sells a crop lot via `sell_spot`; there is no certified-vs-uncertified pair of sales and no failed-audit arm, so the artifact cannot show the premium delta or its removal.
- **F-04:** no certification-specific NAV or buyer-standing bucket exists, so even a successful premium is not attributable beyond a generic cash line.
- **F-09:** the fixed-seed probe is blocked by shared-mount EIO, so no fresh transcript is available.

## How to fix

1. Add a paired `certified` / `uncertified` (and `audit_failed`) mechanic scenario to `src/farmbench/runner/scripted.ts`, publishing each arm's `cashCents`, `profitCents` and hash in `docs/reference/scripted-year-baseline.json`.
2. Add a certification NAV/standing bucket so the premium's effect is visible in `get_nav_breakdown`.
3. Add a seeded dispatcher regression comparing `sell_spot` cash with and without a filed certificate, then re-run the fixed-seed probe once the mount is stable. [[lat.md/validity#Publication gates]]

## Evidence

`docs/reference/scripted-year-baseline.json:14-44,176-208`; `src/farmbench/runner/scripted.ts:1103-1119`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:284,436`; `src/farmbench/engine/scoring.ts#scoreFarmRun`. [[lat.md/validity-evidence#Baselines]] Probe unavailable (shared-mount EIO), see folder README.
