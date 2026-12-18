# Stage 3 — Economic threshold floor

**Verdict: fully functional** for the floor's *existence and gate*; **defective** in the magnitude it prices (WLD-G2).

Evidence basis: **source-verified**. No runtime probe.

## Complete trace

| Trace item | Exact source detail | Class |
|---|---|---|
| Public action | `install_wildlife_control` (enforced by default) and `get_wildlife_status` recommendations | source-verified |
| Schema/availability | `inputSchema` via `schemaWithExtraArgs('install_wildlife_control','field_work',{advisoryOnly:{type:'boolean'}})` (`registry/wildlife.ts:140–146`); `advisoryOnly` admitted by dispatch (`registry-types.ts:234`, `input-schema-fallbacks.ts:115`) | source-verified |
| Single authority | `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` (320–337) is the only caller of `economicThresholdPressure` for vertebrate thresholds; `#wildlifeTreatmentDecision` (343–402) is the only treatment-decision helper | source-verified |
| Formula | `src/farmbench/engine/pests.ts#economicThresholdPressure` (1124–1160): `preventable = cropValueCentsPerAcre * maxYieldLossPct * treatmentEfficacy`; threshold `= clamp(cost / preventable, 0, 1)` — i.e. cost / (crop value × max loss × efficacy), as specified | source-verified |
| Goose floor value | `economicThresholdForSpecies('goose')` uses cheapest targeting control (`repellent`, 900¢, efficacy 0.38) and `maxYieldLossPct = min(0.18, 0.03 × 120) = 0.18` ⇒ threshold `900/(100000×0.18×0.38) = 0.1316`. With bird netting (3,400¢, 0.70) ⇒ `3400/12600 = 0.2698`. | source-verified |
| Below-threshold purchase refused | `installWildlifeControl:703–705` returns `BELOW_ECONOMIC_THRESHOLD` before any ledger posting when `requireEconomicPayback=true`; the tool passes that flag by default (`registry/wildlife.ts:160`) | source-verified |
| Acre-scaled totals | `wildlifeTreatmentDecision` returns `preventableLossCents`/`netBenefitCents` when `acres` supplied (387–400); status and install pass `field.acres` | source-verified |
| Ledger / NAV | Gate refusal is non-destructive: no cash, no ledger write on `BELOW_ECONOMIC_THRESHOLD` (return precedes `postLedgerEntry` at 715) | source-verified |

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | Registered mutation with declared `advisoryOnly` alternative | source-verified | pass |
| Reachable | Default enforcement from public tool; no caller-supplied cost/efficacy/crop value | source-verified | pass |
| Executed | Gate runs before ledger; refusal code registered (`tool-codes.ts:201,738`) | source-verified | pass |
| Effective | A below-threshold goose observation does not silently command a purchase | source-verified | pass |
| Observable/recoverable | `BELOW_ECONOMIC_THRESHOLD` specific; `advisoryOnly=true` research path exists | source-verified | pass |
| Settled/durable | No posting on refusal; no state mutation | source-verified | pass |
| Repeatable/economical | Deterministic from observed values and published constants | source-verified (magnitude defective: WLD-G2) | partial |

## Defect in this stage

**WLD-G2 (High)** — the floor's `maxYieldLossPct` saturates at the 0.18 *aggregate seasonal cap across all species at full pressure*, while the settled goose loss is `pressure × 0.03 × remaining` folded into daily pest quality with a crop pest sensitivity (~0.15 for corn) before reaching `cumulativeQuality`. Source arithmetic puts real goose loss at roughly 0.001–0.004 of crop value, so the guard's 0.18-based `preventableLossCents` overstates benefit by roughly two orders of magnitude and can approve controls that do not pay back on the lot. See `findings-and-fixes.md`.
