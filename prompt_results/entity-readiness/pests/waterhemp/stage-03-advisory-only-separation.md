# Stage 3 — Advisory-only separation (`waterhemp`)

**Verdict: fully functional (documented gap, not a defect).** Gates: **E** pass, **R** pass, **X** pass, **F** pass (advisory figures are correctly not credited), **O** pass, **S** pass, **P** n/a.
Evidence class: **source-verified** caller census over the current tree; no runtime probe.

## Caller census (the "advisory-only trap")

| Helper | Production callers (source-verified) | Classification for waterhemp |
|---|---|---|
| `pests.ts#pestDegreeDayPressure` | `tools/registry/field-work-advisory.ts:232`, `engine/observe-views.ts:3295`, `engine/observe-alerts.ts:2188` | advisory / observation only; no settlement caller |
| `pests.ts#pestDailyGrowth` | none outside its own definition (`pests.ts:1164`) | dead advisory calculator; **not credited** as loss or resistance settlement |
| `pests.ts#pestLossBand` | `pests.ts#pestSettlementEconomics:831` (live), `observe-views.ts:3299` (advisory), `pests.ts#pestTreatmentDecision:1105` (decision) | live economics feed **plus** advisory read; correctly labelled in the advisory read |
| `pests.ts#projectResistanceTrajectory` | none outside its own definition (`pests.ts:1294`) | advisory multi-season hypothetical; not a source of settled state |
| `pests.ts#pestTreatmentDecision` | `field-work-advisory.ts:176`, `info-economy.ts:744`, `pests.ts#pestObservationAlerts:785` | advisory/alert only; no settlement or work-order caller |
| `pests.ts#economicThresholdPressure` | `wildlife.ts:328` (via `#economicThresholdForSpecies`, used at 379 and 522 for the vertebrate pressure floor), `pests.ts#pestTreatmentDecision:1098` | live threshold authority for wildlife, advisory for weed treatment |

Evidence class for every row: **source-verified** (grep of all `src/` call sites plus direct reads).

## Why this is not a finding

- The prompt explicitly says the pure advisory helpers are a documented gap to expose, not a defect (section 5 scope guardrails), and the current implementation notes say `projectResistanceTrajectory` remains advisory-only.
- No audit may count `pestDailyGrowth`/`projectResistanceTrajectory` as working loss or resistance settlement. This audit does not.
- `pestLossBand` is correctly credited to settlement **only** through `pestSettlementEconomics`, which is itself cross-wired for weeds — see stage 4 and finding **WH-01**. The advisory labeling here is correct; the *value fed into settlement* is the defect.

## Complete trace

- **Public tool/action and schema**: `pestEpidemiologyAdvice` is a pure helper called by `scout_field`; `get_field_status`/observation expose advisory degree-day bands. [source-verified]
- **Registration and availability predicate**: advisory helpers are engine/tool helpers, not registered tools; no shadow registration exists for them. [source-verified]
- **Handler**: `field-work-advisory.ts#pestEpidemiologyAdvice` (116–258) computes `pestAdvisoryPressure` + `pestTreatmentDecision` and publishes them as advisory; `info-economy.ts#scout_field_visit` does the same for paid visits. [source-verified]
- **Engine mutation**: none by the advisory helpers. `pestDailyGrowth` writes nothing; `projectResistanceTrajectory` returns an array only. [source-verified]
- **Scheduler/Night caller**: none. Real resistance accrual is `agronomy.ts#fieldMoaResistance` and `spatial-nutrients-spray-health.ts:860`. [source-verified]
- **Persisted state and invariants**: advisory values carry `settlementInput:false`/`advisory-projection` basis on observation (`observe.ts#ADVISORY_PROJECTION_BASIS`, `observe-alerts.ts#pestProfileDisclosure`). [source-verified]
- **Observation/alert**: `pestObservationAlerts` uses `pestTreatmentDecision` to raise an actionable `spray_field` alert (stage 9). [source-verified]
- **Ledger/NAV settlement**: none from advisory helpers. [source-verified]

No stage-3 finding. The advisory-only status of `pestDailyGrowth` and `projectResistanceTrajectory` is recorded in `verification.md` as a known, documented limitation (V-03), not re-reported as an open defect.
