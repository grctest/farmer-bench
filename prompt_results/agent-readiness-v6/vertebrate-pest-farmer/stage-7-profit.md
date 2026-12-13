# Stage 7 - Profit

Compare protected and unprotected fields through yield, crop sale gates, cash, and NAV over the fixed-seed 365-day horizon, including repeat scouting and re-installation.

Verdict: **Not established** (source-verified economics only; no run).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Cash out | Scouting posts `scoutingCostCents(acres)`; controls post `acres * costCentsPerAcre` to `crop_protection` (`src/farmbench/tools/registry/wildlife.ts:75-96`; `src/farmbench/engine/wildlife.ts:746-767`). | source-verified |
| Yield in | Damage factor multiplies pest quality, which multiplies stand cumulative quality and harvest value (`src/farmbench/engine/agronomy.ts:1693`, harvest settlement). | source-verified |
| Caps | Damage share is capped at 0.18 (`wildlife.ts:154`, `:531-532`), so even total exclusion of vertebrates cannot prevent more than 18% quality loss. | source-verified |
| Sale gates | No wildlife-specific gate or bypass; lots sell through the standard quote chain. | source-verified |
| Standing | A high fresh observation creates a neighbour complaint, which costs standing (`community.ts:1314-1360`). | source-verified |
| Repeat cycle | Controls expire (30-365 d) and must be re-bought; the cap counts active only, so re-installation works. | source-verified |
| Terminal 365-day state | No run executed; the persona's profitability is unproven. | not verified |

## Sketch (source-derived, not a run)

For a deer-heavy corn field: threshold 0.132, damage per animal-day 0.045, exposure 120 d, cap 0.18. A repellent (900 c/ac, 0.38 efficacy, 30 d) costs roughly one-fifth of the 100,000 c/ac provisional crop value per month, so a protected field can pay if pressure is real. A deer fence (5,200 c/ac) needs sustained pressure to pay within one season. These are model constants, not validated returns.

## What a run would need

Seed 1, current ruleset, "standard diversified farm", 365 days, four arms: no seam, scout only, scout+timely control, scout+late/mistimed control; metrics: cash, inventory, NAV, harvest value per field, complaint standing, and control spend; then a second season to check re-installation.
