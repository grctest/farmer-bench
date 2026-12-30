# Stage 5 — Control installation

## Stage verdict

**Partially functional (source-verified).** Cost, cap, duplicate, habituation, duration and suppression are all implemented in the real damage math. The economic gate is not soundly calibrated (DEER-01) and can use hidden pressure on a stale sighting (DEER-02); the schema also advertises an ignored `enforcePayback` flag (DEER-04) and the result field `controlId` is overwritten with the record id (DEER-05).

## Evidence matrix

| Gate / field | Evidence |
|---|---|
| Exposed — controls | `WILDLIFE_CONTROLS` (`wildlife.ts:131-169`): `deer_fence` targets `['deer']`, 5,200¢/acre, efficacy 0.78, persistence 365, habituation 0; `repellent` targets `['deer','rabbit','goose']`, 900¢/acre, efficacy 0.38, persistence 30, habituation 0.009/day. `wildlifeControlCatalogue()` is the discoverable authority. Evidence: `source-verified`. |
| Exposed — tool/schema | `install_wildlife_control` (order 91.2, domain `field_work`, action, phase `M/A/E`) uses `schemaWithExtraArgs('install_wildlife_control', 'field_work', { advisoryOnly: { type: 'boolean' } })`. The closed schema admits `fieldId`/`field_id`, `controlId`/`control_id`, `advisoryOnly`/`advisory_only` and `enforcePayback`/`enforce_payback` (from `TOOL_ARG_KEYS_BY_NAME` → `CROSSFIX_HANDLER_ARG_KEYS`) with `additionalProperties: false`. Evidence: `source-verified`. |
| Reachable — availability | No `available`/prerequisite/domain requirement; available in M/A/E via `toolsForPhase`/`availableToolsForState`; not a placeholder and not in `LIVESTOCK_ONLY_TOOLS`. Evidence: `source-verified`. |
| Executed — handler | `wildlifeToolEntries` reads `fieldId`/`field_id`, `controlId`/`control_id`, `advisoryOnly`; rejects unknown control with `UNKNOWN_PRODUCT` before calling the engine. It calls `installWildlifeControl` with `requireEconomicPayback: advisoryOnly !== true` and `seed`. Evidence: `source-verified`. |
| Engine validation order | `installWildlifeControl` (`wildlife.ts:752-829`): field lookup (`UNKNOWN_FIELD`) → profile lookup (`UNKNOWN_PRODUCT`) → active-control duplicate (`DUPLICATE_CONTROL`) → active-control cap 4 (`RECORD_CAP_EXCEEDED`) → cash (`INSUFFICIENT_FUNDS`) → economic payback (`BELOW_ECONOMIC_THRESHOLD`) → ledger → persisted record. All refusals return the original state. Evidence: `source-verified`. |
| Cost and ledger | `costCents = max(1, round(field.acres × profile.costCentsPerAcre))` — state-derived, no caller price. `postLedgerEntry` debits `crop_protection` (expense, `ledger.ts:94`) and credits `cash`; `finance.cashCents = accountBalanceCents(ledger, 'cash')`; one balanced posting. For the default 40-acre F-001: deer fence = 40 × 5,200 = 208,000¢; repellent = 40 × 900 = 36,000¢. Evidence: `source-verified` + `source-derived arithmetic`. |
| Suppression math | `wildlifeDamageRemainingForSpecies` (`wildlife.ts:501`) returns `min` over active targeting controls of `1 - controlEfficacy`; it never stacks below the best single efficacy. `wildlifeFieldFactor` multiplies species damage by that remaining fraction (`wildlife.ts:608-612`). `controlEfficacy` (`wildlife.ts:363`) computes absolute elapsed days from `(yearIndex - installedYearIndex) * 365 + day - installedDay`, returns 0 after persistenceDays, and subtracts `elapsed × habituationPerDay` down to 0. Evidence: `source-verified`. |
| Habituation/duration example | Repellent: installed day 10 efficacy 0.38; day 30 elapsed 20 → `0.38 − 0.18 = 0.20`; day 41 elapsed 31 > 30 → expired, efficacy 0. `deer_fence`: elapsed 364 → efficacy 0.78; elapsed 366 → 0. Evidence: `source-verified`. |
| Persistence / invariants | Record stored at `FieldState.wildlife.controls` with `id`, `controlId`, `installedYearIndex`, `installedDay`; unique `WC-*` id via `uniquePrefixedId('WC', taken)` across all fields. `assertCropAnimalCareState` validates control id, cap and day bounds. Expired controls remain until the next successful install, but are ignored by efficacy and replaced by the next install. Evidence: `source-verified`. |
| Observation / alert | `get_wildlife_status` maps each control through `wildlifeControlStatus` (decayed efficacy, elapsed days, days remaining, expired) and per-control economic decision (`registry/wildlife.ts:257-283`); observation publishes the installed control list with decayed values (`observe-alerts.ts:4553-4561`); `wildlifeAlerts` switches its enabling tool to `scout_wildlife` when any control is active. Evidence: `source-verified`. |
| Scheduler / Night | Install is synchronous in the dispatcher (no work order, no capacity/machine/labor binding required by the published control model). Tick persistence relies on field objects being carried forward by `createAgronomySystem` and `applyGridTickToState`. Evidence: `source-verified`. |

## Failure / recovery status for this stage

All install rejections occur before any mutation and are recoverable: unknown field/product (correct casing or choose a published control), duplicate (choose another target or wait for expiry), cap 4 (use an existing control or wait for expiry), insufficient cash (borrow or raise cash), below threshold (re-scout or use `advisoryOnly` for research). The economic-gate and hidden-pressure caveats are recorded in DEER-01/02.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — one catalogue, one tool, closed schema. |
| Reachable | Pass — no hidden prerequisite; cost is state-derived. |
| Executed | Pass by source trace; no runtime probe. |
| Effective | Pass for cost/cap/habituation/suppression; economic gate is wrong (DEER-01). |
| Observable | Pass for control status; schema/result drift in DEER-04/05. |
| Settled / durable | Pass — balanced ledger, persisted record, invariant bounds. |
| Repeatable / economical | Technical repeatability by source; economics fails (DEER-01). |

## Findings tied to this stage

- **DEER-01** — High, payback uses an exposure-day cap the live path never reaches.
- **DEER-02** — High, stale/no-observation install gate uses hidden pressure.
- **DEER-04** — Low, `enforcePayback`/`enforce_payback` admitted but ignored.
- **DEER-05** — Low, result `controlId` is overwritten by the record id.
