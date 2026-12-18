# Stage 5 — Control installation

**Verdict: partially functional.** Controls charge, cap, decay and genuinely suppress goose in the damage math; the payback gate is mispriced (WLD-G2) and its stale-sighting fallback is hidden (WLD-G1).

Evidence basis: **source-verified**; no runtime probe.

## Complete trace

| Trace item | Exact source detail | Class |
|---|---|---|
| Public action / schema | `install_wildlife_control`, order 91.2, domain `field_work`, phase `M/A/E`; hand-written closed schema with `advisoryOnly:boolean` via `schemaWithExtraArgs` (`registry/wildlife.ts:131–146`); `controlId`/`control_id`, `fieldId`/`field_id` admitted by fallback/alias tables (`input-schema-fallbacks.ts:112–115`, `registry-types.ts`) | source-verified |
| Registration / availability | `wildlifeToolEntries` spread at `registry.ts:155`; no domain/state prerequisite; single registration | source-verified |
| Handler | `registry/wildlife.ts:147–177` validates `isWildlifeControlId`, forwards `requireEconomicPayback: input.advisoryOnly !== true` and `seed: context.seed` into `installWildlifeControl` | source-verified |
| Catalogue | `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` (94–131): `bird_netting` targets `['crow','goose']`, 3,400¢/ac, efficacy 0.70, persistence 120 d, habituation 0.0005/d; `repellent` targets `['deer','rabbit','goose']`, 900¢/ac, efficacy 0.38, persistence 30 d, habituation 0.009/d; `#wildlifeControlCatalogue` (171–189) exposes all with `enablingTool` | source-verified |
| Cost/ledger | `installWildlifeControl:684–727`: `cost = max(1, round(acres × costCentsPerAcre))`; cash check; `postLedgerEntry` debit `crop_protection` / credit `cash`; `finance.cashCents = accountBalanceCents(ledger,'cash')` | source-verified |
| Caps | Duplicate active `controlId` → `DUPLICATE_CONTROL` (678–680); active controls ≥ `MAX_WILDLIFE_CONTROLS_PER_FIELD=4` → `RECORD_CAP_EXCEEDED` (681–683) | source-verified |
| Habituation/duration | `#controlEfficacy` (272–291): `efficacy − elapsed×habituationPerDay`, rounded 3 dp, zero when `elapsed > persistenceDays` | source-verified |
| Suppresses goose | `#wildlifeDamageRemainingForSpecies` (410–429) uses `1 − controlEfficacy` for targeting controls; applied in `wildlifeFieldFactor:524–526` to the same goose damage term | source-verified |
| Ids / uniqueness | `uniquePrefixedId('WC', all controls across fields)` (706–710); observations `WS` ids (804–808) | source-verified |
| Payback gate | `#wildlifeTreatmentDecision` + `economicThresholdForSpecies`; refuses `BELOW_ECONOMIC_THRESHOLD` before posting (703–705); but `observations` fallback to hidden `wildlifePressure` (691–695) | source-verified — WLD-G1, WLD-G2 |
| Persisted state | `field.wildlife.controls` appended; seam survives tick (no pruning in `tick.ts`); efficacy math uses absolute year/day so persists across year boundary | source-verified |
| Observation/alert | Install result echoes `economicPayback`, `netBenefitCents`, `controlCatalogue` (748–763); `wildlifeAlerts` switches enabling tool to `scout_wildlife` once a control is active (`wildlife.ts:854–859`) | source-verified |
| Ledger/NAV | Balanced two-line posting; cash recomputed from ledger; no mint | source-verified |

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | One registered action; `advisoryOnly` declared in provider + dispatch schema | source-verified | pass |
| Reachable | Cash/cap/duplicate/id gates; no caller-forged cost or efficacy | source-verified | pass |
| Executed | Real handler posts ledger and mutates field seam | source-verified | pass |
| Effective | Control reduces the exact goose damage term via `1 − efficacy` | source-verified | pass |
| Observable/recoverable | Bounded cost/threshold/catalogue disclosed; stale-sighting gate uses hidden values | source-verified | partial — WLD-G1 |
| Settled/durable | Balanced ledger, unique id, persists across tick/year | source-verified | pass |
| Repeatable/economical | Decay/expiry make a second cycle possible; benefit sizing wrong | source-verified (WLD-G2) / not re-probed | partial |

**Resolved since prior audit (see `verification.md`):** WLD-*-09/05 — `advisoryOnly` is declared and `requireEconomicPayback` defaults true; WLD-*-03/04 — single `economicThresholdForSpecies` authority and acre-scaled totals; WLD-*-08 — all-zero scout on unseamed field returns unchanged state.
