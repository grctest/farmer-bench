# Findings and fixes — non-crop-asset-insurance farmer

All findings are **source-verified** against the current `src/farmbench` tree.
Line numbers are current-source leads; the symbol owner is authoritative. No tests
or dispatcher probes were run. Severity: **Critical / High / Medium / Low**.

## Summary

| ID | Severity | Title | Stage | Historical lead |
| --- | --- | --- | --- | --- |
| NCAI-01 | Critical | Purchase schema omits sum-insured, deductible and carried | 1 | — |
| NCAI-02 | Critical | `get_non_crop_insurance` schema omits `policy_id` | 4 | INS-01 is **resolved**; this is a different defect |
| NCAI-03 | Critical | `claim_non_crop_loss` schema omits `policy_id` | 4 | — |
| NCAI-04 | High | Inspection gate is dead code (INS-02, still open) | 2 | Prompt "Still open: INS-02" |
| NCAI-05 | High | Building fires cannot produce event-backed loss evidence | 3 | — |
| NCAI-06 | High | Incident loss not asset-bound and ignores containment | 3/4 | `F16-06` in `risk-first-insurance-farmer` (historical) |
| NCAI-07 | Medium | Deductible is caller-elected, not catalog/state-derived | 1 | — |
| NCAI-08 | Medium | `assetCovered` is dead; newly purchased assets immediately insurable | 1/3 | — |
| NCAI-09 | Medium | No annual aggregate across distinct losses | 4 | prior non-crop audit noted per-event key (historical) |
| NCAI-10 | Low | `nonCropPolicyStatus` dead; status omits coinsurance/inspection | 1/2 | — |
| NCAI-11 | Low | No invariant guards the non-crop state seam | 1/4/5 | — |

---

## NCAI-01 — Critical — Purchase schema omits required money arguments

**Evidence.** `exportToolSchemas()` for `enroll_non_crop_policy` lists `policy_id` and
`renewalDay` but **not** `sum_insured_cents`, `deductible_cents` or `carried_cents`.
The handler reads `sumInsuredCents` with default 0 and rejects `<= 0`
(`src/farmbench/tools/registry/insurance.ts:1298-1311`), so a schema-conformant call
always returns `VALIDATION_ERROR`. Root cause:
`src/farmbench/tools/registry.ts#mutationToolArgKeys:392-412` narrows generated keys
to words in the tool description (`registry/insurance.ts:1270-1271`), which names no
money argument. Dispatch validation would accept the keys via the domain-wide
`validationSchemaFor('insurance', true)`, but the provider never sees them.

**Fix (exact).** Give `enroll_non_crop_policy` a hand-written closed `inputSchema` in
`src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (the tool 32.1
entry) declaring `policy_id` (required, string), `sum_insured_cents` (required,
integer > 0), `deductible_cents` (integer >= 0), `carried_cents` (integer >= 0),
`renewal_day` (integer 1..365) and `action`; mark `rate` as ignored (handler already
echoes it at `:1347`). Alternatively, add these keys to `V6_HANDLER_ARG_KEYS` in
`src/farmbench/tools/input-schema-fallbacks.ts` **and** make `mutationToolArgKeys`
honour `handlerArgSurfaceFor(name, { strict: true })` so recorded handler keys are
never dropped for want of a description word.

- **Positive regression**: with a real machine id, `enroll_non_crop_policy`
  (`policy_id=<machine>`, `sum_insured_cents>0`, `renewal_day=365`) returns `OK`, writes
  one `noncrop_policy:` application, and `get_insurance_status` decodes it.
- **Negative regression**: `sum_insured_cents=0` or absent still returns
  `VALIDATION_ERROR`; unknown ids still return `UNKNOWN_ID`; a duplicate id still
  returns `ALREADY_FILED`; a caller `rate` is echoed in `ignoredArgs` and never used.

## NCAI-02 — Critical — `get_non_crop_insurance` schema omits `policy_id`

**Evidence.** `exportToolSchemas()` for this read tool lists `incident_id`, `eventId`,
`loss_day` and paging keys but **no `policy_id`**. Its handler reads
`policyId = stringArg(input, 'policyId')` (`registry/insurance.ts:1117`) and returns
`UNKNOWN_POLICY` for `''` (`:1119-1122`). Its validation schema is the closed
`aliasExpandedSchema(inputSchema)` (`tools/registry.ts:882-883`), so even a guessed
`policy_id` is rejected at `validateToolArgs` (`runner/tool-validation.ts:290-316`).
Root cause: `tools/registry.ts#readToolArgKeys:346-389` keeps an id key only when its
base word appears in the description; the tool description (`registry/insurance.ts:
1113-1114`) never says "policy".

**Fix (exact).** Add a hand-written `inputSchema` to the `get_non_crop_insurance`
entry in `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` with
`policy_id` required, optional `incident_id`/`eventId` and `loss_cents` hint, and
`action`; keep `loss_day`/`reported_day` documented as echoed-only. Or add `policy_id`
to `READ_ARG_ALLOWLIST` in `src/farmbench/tools/registry.ts:304-328` so every read
tool can name an entity id regardless of description wording.

- **Positive regression**: `get_non_crop_insurance(policy_id=<enrolled machine>)`
  with a recorded incident id returns `OK` with `noticeMet`, `payoutCents`,
  `lossDay` from the record, and `ignoredArgs` containing caller `lossDay`.
- **Negative regression**: unknown policy → `UNKNOWN_POLICY`; a bare asset with no
  incident/event → `NO_LOSS_RECORD`; a caller-supplied `lossDay`/`rate`/`sumInsuredCents`
  is echoed in `ignoredArgs` and never changes the payout.

## NCAI-03 — Critical — `claim_non_crop_loss` schema omits `policy_id`

**Evidence.** `exportToolSchemas()` for `claim_non_crop_loss` lists `incident_id`,
`event`, `eventId`, `lossCents`, `loss_day`, `reportedDay` but **no `policy_id`**.
`stringArg(input, 'policyId')` (`registry/insurance.ts:1450`) then resolves an empty
id → `UNKNOWN_POLICY` (`:1452-1459`). A guessed `policy_id` would pass the domain-wide
mutation validation schema, but the provider cannot see it. Root cause: same
`mutationToolArgKeys` narrowing; the description (`registry/insurance.ts:1446-1447`)
uses only the plural "policies", which singularizes to `policie` and never matches
the `policy_id` key.

**Fix (exact).** Add a hand-written `inputSchema` to the `claim_non_crop_loss` entry
in `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` declaring
`policy_id` (required), `incident_id`/`eventId`, `loss_cents` hint, `action`; keep
`loss_day`/`reported_day` in `ignoredArgs`. Systemic alternative: make
`mutationToolArgKeys` (`src/farmbench/tools/registry.ts:392`) union in
`handlerArgSurfaceFor(name, { strict: true })` and add `policy_id` to that tool's
handler surface.

- **Positive regression**: after a recorded machine-fire incident, a claim with
  `policy_id` + `incident_id` inside the 30-day window returns `OK`, posts exactly one
  ledger entry and sets the settled marker.
- **Negative regression**: a call without `policy_id` is refused at validation (not
  silently `UNKNOWN_POLICY`); a second claim on the same incident returns
  `ALREADY_FILED`; a late or lapsed claim returns `CLAIM_DENIED`.

## NCAI-04 — High — Inspection gate is dead code (INS-02, still open)

**Evidence.** `engine/non-crop-insurance.ts#underwriterInspection:272-294` is called
only by `#inspectNonCropPolicy:303-326`, which has no tool or Night caller. The
`#nonCropInspectionKey:296-301` marker is never persisted, the `noncrop_records_missing:`
marker it reads (`:317-321`) is never written, and `exclusions`/`renewalOffered` never
reach state or `get_insurance_status`. Confirmed still open at the current owner; not
reported as resolved.

**Fix (exact).** Register an `inspect_non_crop_policy` entry in
`src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (order 32.15, phase
`M/A/E`, description naming `policy_id`) whose handler calls
`engine/non-crop-insurance.ts#inspectNonCropPolicy(state, policy)` and appends
`inspection.key` to `programsState.applications`. Then make
`settleDueNonCropPremiums` (`engine/non-crop-insurance.ts:762-859`) read that marker
and apply `inspection.premiumUpliftPct` to `renewalPremiumCents` (`:810-813`), and add
`inspectNonCropPolicy(...)` to `get_insurance_status` so `exclusions` and
`renewalOffered` are observable. Add a write site for `noncrop_records_missing:` in
the compliance/filings Night sweep so `RECORDS_INADEQUATE` can actually arise.

- **Positive regression**: after an inspection with high upkeep debt, the policy
  carries `noncrop_inspection:<id>:<year>`, `get_insurance_status` shows
  `NEGLIGENT_MAINTENANCE` and the next premium is uplifted by the published 0.1.
- **Negative regression**: without an inspection the premium uses claim-count uplift
  only; a records-missing inspection refuses renewal (`renewalOffered:false`) and the
  marker appears in state; replaying the inspection in the same year does not mint a
  second marker.

## NCAI-05 — High — Building fires cannot produce event-backed loss evidence

**Evidence.** `engine/events.ts:990-1002` applies structure fire damage via
`burnedStructures` keyed by `structure.id` and `:1054-1062` writes it to state, but
the `EventState` only sets `targetMachineId` for `breakdown`/`fire` on machines
(`:864-869`). `engine/non-crop-insurance.ts#deriveNonCropLossCents:662-685` matches an
event only when `candidate.targetMachineId === policy.policyId`, which a structure id
can never satisfy. A building policy therefore falls back to the bare `asset` source,
and `nonCropObservedLoss` (`registry/insurance.ts:129-168`) returns `null` for that
source → `NO_LOSS_RECORD`.

**Fix (exact).** Add an optional `targetAssetId` (or `targetStructureId`) to the
event record in `src/farmbench/engine/events.ts#createEventSystem` (set it alongside
`targetMachineId` for `burnedStructures` at `:990-1002`), and extend the event match
in `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents:662-685` to
accept `candidate.targetMachineId === policy.policyId || candidate.targetAssetId ===
policy.policyId`. Keep the existing cap at `asset.valueCents` and `sumInsuredCents`.

- **Positive regression**: a structure fire on a policy whose `policy_id` is the
  structure id yields event-sourced `lossCents > 0`, and the claim notice clock runs
  from `clockAtTick(event.startTick)`.
- **Negative regression**: a policy on a different structure returns
  `NO_LOSS_RECORD` for that event; a machine policy does not pay for a structure-only
  event; the fallback `asset` source still cannot open a claim by itself.

## NCAI-06 — High — Incident loss not asset-bound and ignores containment

**Evidence.** `engine/non-crop-insurance.ts#deriveNonCropLossCents:636-660` looks up
an incident by caller `incidentId` only: it does not check any asset id (the
`IncidentState` in `engine/emergency-response.ts:309-325` has none) and does not check
`status`, `lossPosted` or containment. It pays `playbook.lossPerDayCents * elapsedDays`
capped by asset value/sum insured, whereas real incident settlement uses
`lossPerDayCents * (1 - containment * 0.75) * compoundFactor`
(`emergency-response.ts:687-689`). Historical lead `F16-06` in
`prompt_results/agent-readiness-v6/risk-first-insurance-farmer/` flagged contained
incidents as full-value claim bases; re-derived from current source and still true.

**Fix (exact).** Add `targetAssetId?: string` to `IncidentState` in
`src/farmbench/engine/emergency-response.ts:309-325` and populate it in `openIncident`
from the triggering event's `targetMachineId`/structure target (the `IncidentDescriptor`
at `:328-332` is the natural carrier). In
`src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents:636-660`, require
`incident.targetAssetId === policy.policyId`, cap the derived loss by the
containment-adjusted figure already used at `emergency-response.ts:687-689` (expose a
shared helper rather than duplicating arithmetic), and refuse when the incident is
fully contained/loss-posted.

- **Positive regression**: a fire incident bound to the insured machine pays the
  containment-adjusted loss once; a contained incident pays the reduced amount (or
  zero at full containment).
- **Negative regression**: an incident on another asset returns `NO_LOSS_RECORD`
  for the policy; a fully contained incident pays zero; two claims on the same
  incident id pay once.

## NCAI-07 — Medium — Deductible is caller-elected, not catalog/state-derived

**Evidence.** `src/farmbench/tools/registry/insurance.ts:1312-1329` accepts any
`deductibleCents` in `[0, sumInsured)`. No published deductible constant exists in
`engine/non-crop-insurance.ts`; the stage-1 authority gate requires deductible to come
from catalog/state. Rate, by contrast, is engine-owned (`#nonCropRateForAsset:553-558`,
caller `rate` echoed at `:1347`).

**Fix (exact).** Publish `NON_CROP_DEDUCTIBLE_PCT` (and a min/max in whole cents) in
`src/farmbench/engine/non-crop-insurance.ts` beside `COINSURANCE_REQUIRED_PCT:58`, and
derive `deductibleCents` in `enroll_non_crop_policy` from the insured asset's
`insuredAssetValueCents` (or `sumInsuredCents`) via that constant. Echo a caller
`deductible_cents` in `ignoredArgs` as the read tools already do for price keys.

- **Positive regression**: enrolling a machine policy derives a non-zero deductible
  from the asset value; a claim net of coinsurance subtracts exactly that deductible.
- **Negative regression**: a caller supplying `deductible_cents=0` cannot eliminate
  the retention; the value is echoed in `ignoredArgs` and state still holds the
  engine-derived amount.

## NCAI-08 — Medium — `assetCovered` is dead; newly purchased assets immediately insurable

**Evidence.** `engine/non-crop-insurance.ts#assetCovered:328-347` documents that a
newly purchased structure is uncovered until reported, but it has no caller (only a
barrel export in `public/engine.ts:302`). No `reportedDay` is persisted on machines or
structures, and `enroll_non_crop_policy` checks only `hasInsuredAsset`.

**Fix (exact).** Persist a `reportedDay`/`reportedYearIndex` on the machine/structure
state when it is acquired or inspected (add the field in
`src/farmbench/engine/state/types.ts` and set it in the relevant purchase/build tools),
then call `assetCovered(purchasedDay, reportedDay, state.clock.day)` in
`src/farmbench/tools/registry/insurance.ts#enroll_non_crop_policy` (refuse with
`ASSET_NOT_REPORTED`) and again in `claim_non_crop_loss` before computing the payout.

- **Positive regression**: after the report day, the asset can be insured and claimed.
- **Negative regression**: a loss before the report day pays zero; a policy
  registered on an unreported asset cannot be claimed.

## NCAI-09 — Medium — No annual aggregate across distinct losses

**Evidence.** `engine/non-crop-insurance.ts#claimPayoutCents:118-149` caps one payout
at `carriedCents`/`sumInsuredCents`, and `#nonCropSettledClaimKey:374-380` is per
policy/reference/year. There is no accumulated-paid marker, so N distinct incidents in
one year can each pay up to the full sum insured. Historical note: the prior non-crop
audit called the per-policy (not per-event) settlement key a Low; the stronger issue
is the absence of an aggregate.

**Fix (exact).** Add `nonCropAnnualPaidKey(policyId, yearIndex)` in
`src/farmbench/engine/non-crop-insurance.ts` next to `#nonCropClaimCountKey:364-366`;
add `alreadyPaidCents` to `claimPayoutCents`'s options and cap recovery to
`max(0, sumInsured - alreadyPaidCents)`; write the paid increment in
`claim_non_crop_loss` (`registry/insurance.ts:1638-1645`) alongside the settled key.

- **Positive regression**: one loss within the sum insured pays in full.
- **Negative regression**: after a first payout of X, a second, distinct loss cannot
  push total annual indemnity above the sum insured; the excess is refused or clamped.

## NCAI-10 — Low — `nonCropPolicyStatus` dead; status omits coinsurance/inspection detail

**Evidence.** `engine/non-crop-insurance.ts#nonCropPolicyStatus:874-912` is exported
only in `public/engine.ts:639` / `engine-production.ts:27` and the API manifest; no
handler calls it. `get_insurance_status` (`observe.ts:1211-1252`) re-implements policy
decoding inline and omits `penaltyFactor`, `coinsurancePct` and `exclusions`.

**Fix (exact).** In `src/farmbench/tools/registry/observe.ts#get_insurance_status`,
call `nonCropPolicyStatus` with the decoded policy, the asset's replacement value
(`nonCropAssetValueCents` — expose a public wrapper), `currentDay`, re-enrol day,
claim count and inspection exclusions; spread the result into each non-crop row
instead of the inline `basePremiumCents`/`renewalPremiumCents` block.

- **Positive regression**: status shows `coinsurancePct`, `penaltyFactor`, `active`,
  `premiumCents` and inspection exclusions for an insured building.
- **Negative regression**: a policy on an unknown asset reports neutral/zero
  penalty without crashing; no status field is derived from caller input.

## NCAI-11 — Low — No invariant guards the non-crop state seam

**Evidence.** `src/farmbench/engine/state/invariants-insurance.ts#assertInsuranceState:7-122`
validates only `state.insurance?.policies` (crop). The non-crop policy rows are
delimited strings in `programsState.applications` and markers in
`programsState.funds`; `decodeNonCropPolicy` returning `null` only skips the row.

**Fix (exact).** Add `assertNonCropInsuranceState(state)` in
`src/farmbench/engine/state/invariants-insurance.ts` that decodes every
`noncrop_policy:` row, rejects malformed rows, duplicate policy ids, non-safe-integer
money fields, renewal day outside 1..365, a settled marker without a corresponding
ledger posting, and a lapsed+settled combination; call it from the invariant hub
(`engine/state/invariants.ts` composition root).

- **Positive regression**: all three non-crop tools produce states that pass the
  invariant at the Night phase boundary.
- **Negative regression**: a tampered policy string or a settled marker with no
  ledger entry fails at the phase boundary with a domain-specific `TypeError`.
