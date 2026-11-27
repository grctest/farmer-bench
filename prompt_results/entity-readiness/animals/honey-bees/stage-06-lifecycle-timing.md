# Stage 6 — Lifecycle and seasonal timing

**Verdict: Mostly functional.** Nectar/treatment/winter windows fit the 365-day horizon; split gate is state-derived. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Nectar days 60–240, treatment 42, withdrawal 14, requeen 25, winter loss 25–35% | `apiary.json:14-27`; `calibrated-livestock.ts:296-307` | source-verified |
| `deriveSplitReady` gates on queenright, ≥10000 population, no withdrawal, ≥5 kg syrup | `src/farmbench/engine/bees.ts:236-260` | source-verified |
| `deriveWinterRisk` publishes band | `bees.ts:263-273` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_bees action=split/establish/treat` with no caller timing override.
- **Handler / engine mutation.** `deriveSplitReady` decides split eligibility; split creates a new colony record with its own population/health/mites (stage 11); `deriveWinterRisk` is published.
- **Night caller.** Apiary night tick advances all clocks; winter settlement at year boundary (`bees.ts:1369-1420`).
- **State + invariants.** Seasonal stamps persist across yearIndex.
- **Observation / alert.** Winter-risk band and feed ETA published.
- **Ledger / NAV.** Winter loss charged once per colony-year (`winterLossAppliedYearIndex`).
- **Exact source symbols.** `deriveSplitReady` `bees.ts:252`; `deriveWinterRisk` `:263`; `SPLIT_MIN_POPULATION` `:237`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Source arithmetic: 60–240 nectar, 42 treatment, 14 withdrawal, 25 requeen all < 365 → a full establishment→treatment→harvest→winter→split cycle fits.
- Early/late establishment consequences are persisted (no bloom/no feed → risk band). Pass.
