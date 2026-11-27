# Stage 4: Live settlement path — potato_pvy / potato_blackleg (provisional)

**Verdict: Not functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| `PEST_PROFILES` is a single fixed record with the entity key present | `src/farmbench/engine/pests.ts#PEST_PROFILES (98-254)` | source-verified | — |
| `profileForCropState` is the one profile-selection authority; it excludes `provisional` unless a persisted id or explicit include is passed, gates on `susceptibleStages`, and uses insertion order as tie-break | `src/farmbench/engine/pests.ts#profileForCropState (264-311)` | source-verified | PF1/PF2 |
| Weather arithmetic is bounded and validated: degree-days clamp to [base,upper]; rain wetness min(24, precip*2.5), dew min(10, max(0,12-tMin)*(humidity/100)*1.5) | `src/farmbench/engine/pests.ts#pestDegreeDaysForDay (445), #leafWetnessHours (473)` | source-verified | — |
| Disease pressure = thermal*wetness*canopy*(0.6+0.4*inoculum), wetness=(hours-threshold*0.5)/threshold, default threshold 12 | `src/farmbench/engine/pests.ts#diseaseInfectionPressure (504-540)` | source-verified | — |
| `settledPestProfileId` is read but never written by engine code (only hand-built tests write it) | `src/farmbench/engine/crop-completion.ts:147,2190-2192` | source-verified | PF1 |
| Harvest settlement branch coverage | `src/farmbench/engine/crop-completion.ts:1965-2083` | source-verified | PF2/PF7 |

## Complete trace

- **Public tool:** `harvest_crop` work order -> `applyHarvestCompletion` (crop-completion.ts).
- **Handler / engine:** Dry bean: `sclerotiniaDiseasePressure` at 2070 + fungicide efficacy at 2079-2081. Corn/soy: `stand.infectionPressure` at 2049-2064. Potato: `potatoBlightPressure`/`potatoBlightTimingAdjustment` at 2008-2044 (no provisional profile).
- **Settlement profile:** crop-completion.ts:2185-2202 -> `pestSettlementEconomics` (pests.ts:423) -> `pestLossBand`.
- **Persisted state:** Lot grade US No. 2 below 0.92 (dry bean/corn-soy), `diseasePressure` stamped on lot at 2283-2284.
- **Ledger / NAV:** Value factor multiplies `settledValueFactor` at 2160-2171; inventory lot value priced by `computeNav` (scoring.ts:540-565).

## Findings raised in this stage

- PF1
- PF2
- PF8
- PF10

## Regression proposals

- **Positive:** A wet unsprayed host lot settles lower value/grade and the booked figure matches the profile band.
- **Negative:** A sprayed, in-window host lot retains grade; a potato PVY/blackleg lot (no branch) and a sunflower sclerotinia lot show no profile-driven loss (current defects).
