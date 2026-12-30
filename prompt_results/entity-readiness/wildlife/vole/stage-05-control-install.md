# Stage 5 — Control installation

## Stage verdict

**Partially functional (source-verified).** The catalogue, pricing, duplicate/cap/cash gates, ledger posting, habituation and persistence all exist and are live; `rodent_control` genuinely suppresses vole damage in the same damage math. Low-severity defects remain in schema-to-handler alias handling (VOLE-04), the returned `controlId` collision (VOLE-05), missing required-argument alternatives (VOLE-07), and the undisclosed fact that installing a control also activates the hidden damage model (VOLE-08).

## Evidence matrix

| Gate / field | Evidence | Class |
|---|---|---|
| Catalogue | `wildlifeControlCatalogue` (`wildlife.ts`) returns every control with targets/cost/efficacy/persistence/habituation and `enablingTool: 'install_wildlife_control'`; `buildObservation` also publishes the controls. `rodent_control` targets `['vole']`. | source-verified |
| Tool entry | `install_wildlife_control` in `registry/wildlife.ts:134`, domain `field_work`, phase `M/A/E`, action `install_wildlife_control`; schema is `schemaWithExtraArgs(..., { advisoryOnly: { type: 'boolean' } })`. | source-verified |
| Argument handling | `fieldId`/`field_id`, `controlId`/`control_id` via `stringArgAny`; unknown control → `UNKNOWN_PRODUCT`; `advisoryOnly` → `requireEconomicPayback = input['advisoryOnly'] !== true`. | source-verified |
| Duplicate | Active controls filtered by `controlEfficacy > 0`; installing the same `controlId` while active → `DUPLICATE_CONTROL` before any ledger entry. Expired controls no longer block re-install. | source-verified |
| Cap | Active count `>= MAX_WILDLIFE_CONTROLS_PER_FIELD (4)` → `RECORD_CAP_EXCEEDED`. Expired records are dropped from state when a new control is stored, so the cap is on active controls. | source-verified |
| Cash gate | `costCents = max(1, round(acres × costCentsPerAcre))` (40 ac × 1400 = 56,000¢); `cashCents < costCents` → `INSUFFICIENT_FUNDS` before posting. | source-verified |
| Ledger | `postLedgerEntry` debits `crop_protection` (expense account in `ledger.ts`) and credits `cash`; `finance.cashCents` re-read from ledger balance. Single posting per install. | source-verified |
| Persistence / habituation | Record stores `installedYearIndex`/`installedDay`; `controlEfficacy` = `efficacy − elapsed × habituationPerDay`, `0` when `elapsed > persistenceDays`. For `rodent_control`: day 0 → 0.62, day 30 → 0.56, day 60 → 0.50, day 61 → 0. | source-verified |
| Suppression in damage math | `wildlifeDamageRemainingForSpecies` returns `min(1, 1 − best single active efficacy)` per species; `wildlifeFieldFactor` multiplies its damage by that factor. Controls never stack below the best single efficacy. | source-verified |
| State seam activation | `installWildlifeControl` writes `field.wildlife = { controls: [...], observations: field.wildlife?.observations ?? [] }`, which creates the seam even when no scouting record exists. The install tool description does **not** state this (see VOLE-08). | source-verified |
| Payback guard | Default `requireEconomicPayback: true` refuses below-threshold installs; `advisoryOnly: true` opts out; result includes `economicPayback`, `economicPaybackAdvisoryOnly`, and acre-scaled payback maths (`wildlifeTreatmentDecision`). | source-verified |
| Result `controlId` collision | `installWildlifeControl` returns `data.controlId = control.id` (the `WC-*` record) and the handler spreads it after the published `controlId`, so the returned `controlId` is the record id (VOLE-05). | source-verified |

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — single registry entry, schema admits all handler arguments/aliases; `advisoryOnly` boolean declared. |
| Reachable | Pass — `field_work` domain, `M/A/E` phases, no prerequisite. |
| Executed | Pass by source trace (synchronous mutation; no work-order path needed). |
| Effective | Pass — charges the published cost and reduces the same damage factor. |
| Observable | Partial — hook/cost/threshold returned, but install's activation of hidden pressure is undisclosed and the returned `controlId` round-trip fails. |
| Settled / durable | Pass — ledger and field records persist across ticks; invariants bound the records. |
| Repeatable / economical | Controls expire and can be re-installed; economics fail (VOLE-01). |

## Findings tied to this stage

- **VOLE-04** — Low, ignored schema aliases.
- **VOLE-05** — Low, `controlId` overwritten by record id.
- **VOLE-07** — Low, no required-argument alternatives.
- **VOLE-08** — Low, undisclosed seam activation.
