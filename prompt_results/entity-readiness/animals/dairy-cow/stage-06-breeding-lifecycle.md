# Stage 6 — Breeding and lifecycle timing (dry-off drift)

**Verdict: Partially functional.** 283-day gestation and 60-day dry period are advertised; two different dry-off authorities exist. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `BREEDING_WINDOWS.cow` = 450 d, BCS 2.5, 283 d | `src/farmbench/engine/livestock-breeding.ts:36-41` | source-verified |
| Catalog `dairy_cow.cycle` = 283 d gestation, 305 d lactation, 60 d dry | `animals.json:120` | source-verified |
| `dairyDryOffDue` = `lactationDays - dryPeriodDays` = **245** | `src/farmbench/engine/calibrated-livestock.ts:241-248` | source-verified |
| Tick uses `dairyDryOffDue` | `src/farmbench/engine/livestock-tick.ts:855-870` | source-verified |
| `advanceHerdGestation` uses `shouldDryOff(day)` with default 0 → **305** | `livestock-breeding.ts:253-260`; `dairy-operations.ts:539-544` | source-verified |
| `woodLactationYieldLbPerDay` peak days 50–60, RHA band | `calibrated-livestock.ts:135-170` | source-verified |

## Full trace

- **Public tool / exact schema.** Breeding work order sets `herd.breeding.status='bred'`; dry-off action uses `shouldDryOff` advisory (`dryOffEconomics`).
- **Handler / engine mutation.** `advanceHerdGestation` resets `lactationDay` to `DRY_OFF_LACTATION_DAY=305` (`:10`, `:253-260`) for open dry cows; the tick's `dairyDryOffDue` marks dry at 245.
- **Night caller.** Both run at Night; the two thresholds disagree (DC-01).
- **State + invariants.** `lactationDay`, `breeding`, `daysSinceBirth`; bounded days.
- **Observation / alert.** `DRY_OFF` notice at 245 from the tick.
- **Ledger / NAV.** Lactation curve drives milk value; dry cows stop accruing milk.
- **Exact source symbols.** `dairyDryOffDue` `calibrated-livestock.ts:241`; `shouldDryOff` `dairy-operations.ts:539`; `advanceHerdGestation` `livestock-breeding.ts:233`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- 283 d gestation < 365 horizon; 305 d lactation + 60 d dry spans year boundary but persists via `lactationDay`.
- Wood curve peaks in 50–60 d band (`b/c = 0.2/0.0035 ≈ 57`), RHA band 24500–26500 lb exists (`calibrated-livestock.ts:137`). Pass.
- "Dry-off at day 245" is implemented by the tick helper, but `advanceHerdGestation` still keys at 305 → DC-01 (Medium).
