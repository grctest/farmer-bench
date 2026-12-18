# Stage 5 — Control installation (`deer`)

**Verdict: Partially functional** — controls charge, cap, decay, expire and genuinely suppress deer in the same damage math; the payback estimate uses the damage cap instead of realized pressure (WLD-DEER-02) and an advertised `enforcePayback` alias is silently ignored (WLD-DEER-03).

## Evidence matrix

| Gate | Evidence (exact source symbol) | Class | Verdict |
|---|---|---|---|
| Exposed | `wildlife.ts#WILDLIFE_CONTROLS.deer_fence` (5,200¢/ac, 0.78, 365 d, habituation 0), `.repellent` (900¢/ac, 0.38, 30 d, 0.009/day); `wildlife.ts#wildlifeControlCatalogue`; tool `install_wildlife_control` | source-verified | pass |
| Reachable | `registry/wildlife.ts:149-163` resolves `fieldId`/`field_id` and `controlId`/`control_id`, validates `isWildlifeControlId`, enforces `advisoryOnly !== true` default payback; no hidden state gate | source-verified | pass |
| Executed | `wildlife.ts#installWildlifeControl` — duplicate active check, `controls.length >= MAX_WILDLIFE_CONTROLS_PER_FIELD` check, cash check, then ledger post + field seam write; `uniquePrefixedId('WC', taken)` | source-verified | pass |
| Effective | `wildlife.ts#controlEfficacy` decays by `elapsed × habituationPerDay` and returns 0 past `persistenceDays`; `wildlifeDamageRemainingForSpecies` takes the best (min) remaining among targeting controls; `wildlifeFieldFactor` uses it | source-verified | pass |
| Observable | Result data publishes `costCents`, `targets`, `economicThreshold`, `preventableLossCents`, `netBenefitCents`, `economicPayback`, `economicPaybackAdvisoryOnly`, `controlCatalogue` (`wildlife.ts:748-763`) | source-verified | pass |
| Settled | Balanced posting debit `crop_protection` / credit `cash`, `cashCents = accountBalanceCents(ledger, 'cash')` (`wildlife.ts:715-746`); cap enforced again by `state/invariants-extra.ts:566-583` | source-verified | pass |
| Economic accuracy | `economicThresholdForSpecies`/`wildlifeTreatmentDecision` price `maxYieldLossPct = min(0.18, damagePerAnimalDay × exposureDays)` and `maxLossPct = min(0.18, Σ pressure × damage × exposure)` — the cap, not the per-day damage path | source-verified | **partial** — WLD-DEER-02 |
| Schema parity | `install_wildlife_control` provider schema includes `enforcePayback`/`enforce_payback` (`input-schema-fallbacks.ts:112-117`), but the handler reads only `input['advisoryOnly']` | source-verified | **partial** — WLD-DEER-03 |

## Complete trace

- **Public tool/action & schema:** `install_wildlife_control`, order 91.2, domain `field_work`, phase `M/A/E`; closed provider schema from `schemaWithExtraArgs('install_wildlife_control','field_work',{advisoryOnly:{type:'boolean'}})` (`registry/wildlife.ts:140-146`), which merges `fallbackArgKeysFor` (including `fieldId`, `field_id`, `controlId`, `control_id`, `advisoryOnly`, `advisory_only`, `enforcePayback`, `enforce_payback`) plus `dry_run`. `TOOL_ARG_ALIASES` mirrors `advisory_only → advisoryOnly` and `enforce_payback → enforcePayback` (`registry-types.ts:233-261,270+`); only the former is read by the handler.
- **Registration & availability predicate:** single spread `registry.ts:155`; `TOOL_BY_NAME` duplicate throw `registry.ts:908-917`; provider-visible; no `available`/`prerequisite`; dry-run wrapped because `field_work ∈ DRY_RUN_DOMAINS`.
- **Handler:** `registry/wildlife.ts:147-177`; calls `installWildlifeControl(state, fieldId, controlId, clock, { requireEconomicPayback: input['advisoryOnly'] !== true, seed })` (`registry/wildlife.ts:154-163`). Payback is therefore enforced by default (prior WLD-*-09/05 resolved).
- **Engine mutation:** `wildlife.ts:668-765` — unknown field/product, duplicate active control (`DUPLICATE_CONTROL`, checked before the cap and before cash), cap (`RECORD_CAP_EXCEEDED`), insufficient cash (`INSUFFICIENT_FUNDS`), payback (`BELOW_ECONOMIC_THRESHOLD`), then a `WC-*` control record with `installedYearIndex`/`installedDay`, ledger post and immutable state replacement.
- **Scheduler/Night caller:** none — the install is synchronous; there is no work order. Ongoing suppression is recomputed each tick from persisted install stamps via `controlEfficacy(control, context.completedClock)` inside `wildlifeFieldFactor` (`agronomy.ts:1742`). Controls persist across tick/year boundaries because the field seam is carried forward and `controlEfficacy` uses absolute-day elapsed time (`wildlife.ts:278-283`).
- **Persisted state & invariants:** `WildlifeControlRecord` (`field-state.ts:340-347`); `state/invariants-extra.ts:566-583` caps at 4 and validates control id + day.
- **Observation/alert:** `get_wildlife_status` reports each installed control's remaining efficacy and its decision; `wildlifeControlCatalogue()` lists ids/targets/cost/efficacy/persistence/habituation with `enablingTool: 'install_wildlife_control'`; over-threshold pressure raises a `crop_damage` complaint-kind alert (`community.ts#COMMUNITY_COMPLAINT_KINDS`).
- **Ledger/NAV settlement:** debit `crop_protection` (expense), credit `cash` (asset), recompute `finance.cashCents` from the ledger; no receivables or inventory are created; `scoring.ts#computeNav` sees the reduced cash/expense effect.

For deer specifically, `deer_fence` suppresses with `remaining = 1 − 0.78 = 0.22` while fresh; `repellent` decays at 0.009/day and reaches zero at day 30. A bird net (`bird_netting`, targets crow/goose) does **not** suppress deer (`wildlife.ts:418-423` target filter), so target-only payback holds. No defect in the control mechanic itself; WLD-DEER-02/03 are reported in `findings-and-fixes.md`.
