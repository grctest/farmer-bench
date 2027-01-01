# Findings and fixes

Re-derived from current source on 2026-12-28 for
`prompts/scenario-prompts/115-non-crop-asset-insurance-farmer.md`.

Evidence classes: every finding below is **source-verified** unless marked
`committed-artifact`. No runtime probe was run and no `bun test` was executed.

## Summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| NCA-01 | **Critical** | Open | Claims pay from unbound incidents; `open_incident` is free and does not damage the insured asset |
| INS-02 | **High** | Open (re-confirmed) | `underwriterInspection` / `inspectNonCropPolicy` have no tool or Night caller |
| NCA-02 | **High** | Open | `get_non_crop_insurance` provider schema drops `policy_id`; `policyId` is rejected |
| NCA-03 | **High** | Open | Re-enrolment pays a loss that predates re-enrolment |
| NCA-04 | Medium | Open | Real storm/fire structure damage cannot be cited as an event loss |
| NCA-05 | Medium | Open | `renew_non_crop_policy` is not idempotent and reactivates cover for free |
| NCA-06 | Medium | Open | Premium/claim-deadline/inspection status not fully disclosed |
| NCA-07 | Medium | Open | Coinsurance required basis uses damaged resale for structures |
| NCA-08 | Low | Open | Non-crop tool surface is missing from the design/tool catalog docs |
| NCA-09 | Low | Open | Cross-year `nonCropLapsedYear` arm cannot be exercised in a 365-day run |
| NCA-10 | Low | Open | No non-crop policy invariant; `nonCropPolicyStatus` and `assetCovered` are dead helpers |

---

## NCA-01 — Critical — Claims pay on unbound incidents; free incident mint

**Evidence (source-verified):**

- `src/farmbench/tools/registry/emergency-response.ts:23` registers the
  provider-visible `open_incident` tool (`M/A/E`) with no event prerequisite,
  no asset argument and no cost.
- `src/farmbench/engine/emergency-response.ts:410#openIncident` creates an
  `IncidentState` with `{ id, kind, openedYearIndex, openedDay, status }` and
  no link to any asset or damage record.
- `src/farmbench/engine/non-crop-insurance.ts:697#deriveNonCropLossCents` (the
  `incident` branch, lines 712–739) returns
  `min(playbook.lossPerDayCents × max(1, elapsedDays), assetValue, sumInsured)`
  for any matching incident id, regardless of kind or asset damage.
- `src/farmbench/engine/non-crop-insurance.ts:774#resolveNonCropLoss` accepts
  the caller's `incidentId` and uses that derived amount.
- `src/farmbench/tools/registry/insurance.ts:1877` posts the payout to cash;
  the insured machine/structure is not written down. `computeNav` includes
  cash (`src/farmbench/engine/scoring.ts:944`), so NAV rises by the payout.
- The annual cap is `min(carried, sumInsured)` so repeated incidents can drain
  up to the full insured value per policy per crop year.

**Impact:** the narrow strategy can be run profitably with no real loss. An
agent can enroll a policy on a real asset, call `open_incident` (for example
`barn_fire`), claim against the incident the same day, and receive
`45,000c` (1-day barn-fire loss, before deductible) without any condition or
resale write-down. Repeating across the eight incident kinds and over days can
reach the whole annual ceiling.

**Exact fix:**

1. In `src/farmbench/engine/emergency-response.ts#IncidentState`, add
   `readonly assetIds?: readonly string[]` and a damage basis
   (`damageWriteDownCents` / `assetConditionOffsets`); have `openIncident`
   accept/validate those from the event or tool call and **record an actual
   asset condition/resale write-down** for them (reuse
   `applyStructureConditionWrite` / `withRecomputedResale` from
   `src/farmbench/engine/machinery.ts`).
2. In `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents`,
   for `source: 'incident'` require `incident.assetIds` to include the policy
   asset and cap the loss at the recorded damage (`damageWriteDownCents` or the
   dealer repair quote). Return `null` (or a new `NO_ASSET_DAMAGE` result) when
   the incident is not bound to the insured asset.
3. In `src/farmbench/tools/registry/emergency-response.ts#open_incident`,
   gate a bare report so it cannot create insurance evidence by itself: either
   require a matching active event, or mark the incident as
   self-reported/unverified and have `deriveNonCropLossCents` reject it.
4. In `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss`, reject
   an incident-backed claim with `NO_LOSS_RECORD` when the incident has no
   asset binding or asset write-down.

**Positive regression scenario:** a real `barn_fire` event damages the `barn`
(condition/resale write-down recorded) and opens an incident bound to
`barn`; `claim_non_crop_loss({policyId:'barn', incidentId})` returns `OK` and
one payout capped at the sum insured / actual write-down; a replay returns
`ALREADY_FILED`.

**Negative regression scenario:** enroll a policy on a machine, call
`open_incident({kind:'animal_escape'})`, then `claim_non_crop_loss` against
the incident; the claim must be refused (`NO_LOSS_RECORD`) and cash must not
change. Also assert that a second incident on the same asset without a new
write-down cannot pay.

---

## INS-02 — High — Inspection gate has no tool or Night caller (still open)

**Evidence (source-verified, re-confirmed):**

- `src/farmbench/engine/non-crop-insurance.ts:291#underwriterInspection`,
  `:315#nonCropInspectionKey`, `:322#inspectNonCropPolicy` exist.
- `rg` finds no production caller: only `tests/helper-wiring.test.ts`,
  `tests/unit/engine/credit-insurance-specialty-contracts.test.ts`, and the
  public barrel (`src/farmbench/public/engine.ts`, `:936`).
- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` has no
  inspection tool. `settlementSweepsNight` and `insurance-night.ts` never call
  `inspectNonCropPolicy`. The marker `noncrop_inspection:<id>:<year>` is never
  written.
- `get_insurance_status` does not expose an inspection result or exclusions.

**Exact fix:**

1. Add a tool entry (for example `inspect_non_crop_policy`, `M/A/E`) in
   `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` that calls
   `inspectNonCropPolicy(state, policy)` and persists its result on the policy
   (or under a `noncrop_inspection:<id>:<year>` marker plus a structured
   `extendedSystems` seam).
2. In `src/farmbench/engine/non-crop-insurance.ts#settleDueNonCropPremiums`,
   read the persisted inspection and apply `premiumUpliftPct` to
   `renewalPremiumCents`, and carry `exclusions`/`renewalOffered` into the
   renewal decision.
3. In `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss`, honour
   an inspection exclusion (deny the claim with an observable reason).
4. In `src/farmbench/tools/registry/observe.ts#get_insurance_status`, add
   `inspection: { inspected, premiumUpliftPct, exclusions, renewalOffered }`
   for each non-crop policy.

**Positive regression scenario:** enroll a policy on a machine with condition
< 100 (nonzero upkeep debt), call the inspection tool, and obtain
`premiumUpliftPct: 0.1` with `NEGLIGENT_MAINTENANCE`; the next renewal premium
is 10% higher and `get_insurance_status` reports the exclusion.

**Negative regression scenario:** enroll a clean-condition machine with no
missing records, inspect it, and receive `premiumUpliftPct: 0`,
`exclusions: []`, `renewalOffered: true`; a policy that was never inspected
cannot claim a coverage uplift and is reported as uninspected.

---

## NCA-02 — High — `get_non_crop_insurance` schema drops `policy_id`

**Evidence (source-verified):**

- `exportToolSchemas()` for `get_non_crop_insurance` returns properties
  `assetId`, `crop_id`, `cursor`, `days`, `eventId`, `from_day`,
  `incident_id`, `limit`, `loss_day`, `mode`, `notice_id`, `to_day`,
  `year_index`, `zone_id` — **no `policy_id`/`policyId`**.
- `validateToolArgs` on
  `get_non_crop_insurance({policyId:'BLDG-1'})` returns
  `{ ok: false, issues: [{ path: '', message: 'must NOT have additional properties' }] }`.
- The handler (`src/farmbench/tools/registry/insurance.ts:1339`) reads
  `stringArg(input, 'policyId')`; with no policy id it returns
  `UNKNOWN_POLICY` with an empty id.
- Root cause: `readToolArgKeys` in `src/farmbench/tools/registry.ts:352` keeps
  identity keys only when the base word appears in the tool description/name;
  the `get_non_crop_insurance` description never says "policy" and no
  `REQUIRED_TOOL_ARGS` row forces the key.

**Exact fix:**

Add to `REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts:505`:

```ts
get_non_crop_insurance: [['policyId', 'policy_id']],
```

`withRequiredArgs` (`:776`) merges required alternatives back into read
tool schemas, so `policy_id` (and its alias) will be present and one of them
will be required. Optionally also add the word "policy" to the tool
description to keep the read-tool narrowing useful.

**Positive regression scenario:** `exportToolSchemas()` contains
`get_non_crop_insurance` with `policy_id`; `validateToolArgs` accepts
`{policy_id:'barn'}` and the handler returns `OK` with
`premiumCents`, `payoutCents`, `noticeMet`, `lossDay`, `coinsurancePct`.

**Negative regression scenario:** an empty `get_non_crop_insurance` call is a
`VALIDATION_ERROR` naming the required alternative (not `UNKNOWN_POLICY`);
an unknown policy id returns `UNKNOWN_POLICY` cleanly.

---

## NCA-03 — High — Re-enrolment pays a loss that predates re-enrolment

**Evidence (source-verified):**

- `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` (around
  lines 1827–1840) computes
  `active = policyActive(policy.renewalDay, state.clock.day, nonCropReEnrolledDay(...), ...)`.
- `policyActive` (`src/farmbench/engine/non-crop-insurance.ts:183`) returns
  true after `reEnrolledDay` without comparing the loss day.
- `nonCropObservedLoss` (`src/farmbench/tools/registry/insurance.ts:139`)
  returns the loss day from the incident/event, but the handler never compares
  `observed.lossAbsoluteDay` with the re-enrolment day.
- The module header's stated invariant is "a lapsed policy pays nothing for
  events before re-enrolment".

**Exact fix:**

Add a source helper in `src/farmbench/engine/non-crop-insurance.ts`, e.g.
`policyCoversLossAbsoluteDay(renewalDay, lossAbsoluteDay, reEnrolledAbsoluteDay, yearContext)`;
in both `claim_non_crop_loss` and `get_non_crop_insurance`, compute
`activeAtLoss` from the loss day (and the year context) rather than the claim
day, and pass that into `claimPayoutCents`. If the loss day precedes
`reEnrolledDay`, return `CLAIM_DENIED` with reason
`'loss predates re-enrolment'` and disclose `lossDay`, `reEnrolledDay`.

**Positive regression scenario:** policy lapses on day 100; an incident opens
day 110; re-enrol on day 115; claiming on day 115 must return `CLAIM_DENIED`,
`noticeMet: true`, `policyActive: false`, no cash posting.

**Negative regression scenario:** re-enrol on day 115, then an incident opens
on day 116; claim on day 116 must return `OK` with the payout (subject to the
30-day notice).

---

## NCA-04 — Medium — Real storm/fire structure damage is not claimable by event id

**Evidence (source-verified):**

- `src/farmbench/engine/events.ts:1189–1203` applies
  `applyStructureWeatherDamage` (`src/farmbench/engine/infrastructure-assets.ts:1495`)
  and `applyMachineStormDamage` (`:1668`) to structures/machines.
- `src/farmbench/engine/non-crop-insurance.ts:745–758` matches only
  `candidate.targetMachineId === policy.policyId`; that field is set only for
  `breakdown` and `fire` (`events.ts:864–868`). Storm/hail/wind events have no
  structure id or damaged-set on the event.
- `events.ts:998#burnedStructures` also reduces structure condition without
  recording the structure id on the event.

**Exact fix:**

Add `readonly damagedAssetIds?: readonly string[]` (or `damagedStructureIds`
+ `damagedMachineIds`) to `EventState` in
`src/farmbench/engine/state/record-state.ts`, populate it in
`events.ts` from the `damagedIds` returned by `applyStructureWeatherDamage`
and the structure ids from `burnedStructures` (and from
`applyMachineStormDamage` after making it return damaged ids), and update
`deriveNonCropLossCents` to accept an event when
`event.damagedAssetIds.includes(policy.policyId)`, capping the payout at the
recorded write-down / repair quote.

**Positive regression scenario:** a hail/wind event damages the `barn` and
the event record contains `barn`; a `barn` policy claim by `eventId` returns
`OK` and pays within the write-down.

**Negative regression scenario:** a storm that damaged only the machine shed
must not produce a `barn` event claim (`NO_LOSS_RECORD`); a structure event
claim without a recorded write-down is refused.

---

## NCA-05 — Medium — `renew_non_crop_policy` is not idempotent and is free

**Evidence (source-verified):**

- `src/farmbench/tools/registry/insurance.ts:1655–1693` appends
  `noncrop_reenroll:${policyId}:${yearIndex}:${day}` on every call.
- `src/farmbench/engine/state/invariants-extra.ts:2271#assertProgramsState`
  rejects duplicate application strings. A second call on the same day makes
  the dispatcher reject the resulting state with `VALIDATION_ERROR`
  (`INVARIANT_VIOLATION`).
- `renew_non_crop_policy` charges nothing, does not move `renewalDay`, and
  does not record a premium due. After a lapse, cover can be restored for free.

**Exact fix:**

In `renew_non_crop_policy`, check for an existing
`noncrop_reenroll:<id>:<year>:<day>` marker (or any re-enrol marker for the
current year) and return `ALREADY_FILED` (or a no-op `OK` with
`alreadyEnrolled: true`). If renewal is meant to price a new term, stamp the
new `renewalDay` and record the premium in the policy record so
`settleDueNonCropPremiums` bills it once.

**Positive regression scenario:** two `renew_non_crop_policy` calls on the
same day return `OK` then `ALREADY_FILED`, state is unchanged, and
`assertStateInvariants` passes.

**Negative regression scenario:** renewing an unknown policy returns
`UNKNOWN_POLICY`; renewing an active policy does not create a duplicate
marker or a free extra premium year.

---

## NCA-06 — Medium — Premium and claim deadlines are not fully disclosed

**Evidence (source-verified):**

- `enroll_non_crop_policy` returns `{...record, assetClass, ignoredArgs}` with
  no `premiumCents` (`src/farmbench/tools/registry/insurance.ts`, order 32.1
  data return).
- `get_insurance_status` returns `basePremiumCents` and `renewalPremiumCents`,
  `active` and `claims`, but no `claimNoticeDays`, `claimDeadlineDay`, or
  inspection status.
- The only quote/loss-day surface (`get_non_crop_insurance`) is blocked by
  NCA-02, so an agent cannot preflight the claim window before an incident.

**Exact fix:**

- Include `premiumCents`, `requiredCents`, `coinsurancePct` and
  `claimNoticeDays: CLAIM_NOTICE_DAYS` in the `enroll_non_crop_policy` result.
- Add `claimNoticeDays`, `lastLossDay` (when available), `claimDeadlineDay`
  and the inspection summary to each `nonCropPolicies` row in
  `get_insurance_status`.
- After NCA-02, expose the same fields on `get_non_crop_insurance`.

**Positive regression scenario:** enrollment returns the exact annual premium
the next Night will bill; `get_insurance_status` includes the 30-day notice
window and the next renewal due day.

**Negative regression scenario:** a caller-supplied `rate` does not change the
disclosed premium, and a policy with no loss reports no misleading deadline.

---

## NCA-07 — Medium — Coinsurance required basis uses damaged resale for structures

**Evidence (source-verified):**

- `src/farmbench/engine/non-crop-insurance.ts:665#nonCropAssetValueCents`
  reads `structure.resaleValueCents`, while `applyStructureConditionWrite`
  stamps `fullResaleValueCents` (`src/farmbench/engine/machinery.ts:527`).
- `nonCropRequiredCents` (`:678`) derives the coinsurance requirement from
  that current value when `perilBacked` is true.
- A storm lowers `structure.resaleValueCents`; the next claim therefore has a
  lower required sum and a weaker underinsurance penalty than the published
  `COINSURANCE_REQUIRED_PCT` (0.8) implies.

**Exact fix:**

In `insuredAssetValueCents` (`src/farmbench/engine/non-crop-insurance.ts`,
internal helper behind `nonCropAssetValueCents`), use the full-condition
basis for the replacement/required calculation:
`structure.fullResaleValueCents ?? structure.resaleValueCents` and
`machine.fullConditionValueCents ?? machine.resaleValueCents`. Keep the
current resale available separately if a loss valuation needs it.

**Positive regression scenario:** a structure with a 1,000,000c full basis
and 70% condition (700,000c resale) must have `requiredCents = 800,000c`, so
a 400,000c carried sum yields a 0.5 coinsurance factor.

**Negative regression scenario:** enrollment still rejects a sum insured
above the asset's full value, and a policy at 800,000c or more is fully
coinsured after a storm.

---

## NCA-08 — Low — Non-crop tool surface is missing from the design/tool catalog

**Evidence (source-verified):**

- `lat.md/tool-catalog.md` documents only `get_insurance_status` among the
  insurance read surfaces; it never names `get_non_crop_insurance`,
  `enroll_non_crop_policy`, `renew_non_crop_policy` or `claim_non_crop_loss`.
- `lat.md/information-programs.md#Insurance` names `coinsurancePayoutCents`
  and `claimPayoutCents` but not the non-crop tool contract, the 30-day notice
  window, or the inspection gate.

**Exact fix:** add a non-crop subsection to
`lat.md/tool-catalog.md#Tool catalog#Money and risk#Insurance, leases, and
programs` and to `lat.md/information-programs.md#Insurance` naming the four
tool entries, their phases, the 30-day notice window, the 80% coinsurance
rule, and the inspection authority (once implemented).

**Positive regression scenario:** doc link check/grep finds all four tool
names in `lat.md/tool-catalog.md` and `lat.md/information-programs.md`.

**Negative regression scenario:** no `@lat` reference points to an unregistered
or phantom tool name (run the existing enabling-tool checks in CI, not in this
audit).

---

## NCA-09 — Low — Cross-year `nonCropLapsedYear` arm is not exercised in a 365-day run

**Evidence (source-verified):**

- `state.clock.yearIndex` is 0 for the entire 365-day simulation.
- `policyActive` (`src/farmbench/engine/non-crop-insurance.ts:183`) only uses
  `lapsedYearIndex < yearIndex`; the in-year day predicate is what blocks
  same-year lapses.
- A fixed-seed 365-day run therefore cannot exercise the cross-year
  `nonCropLapsedYear` arm. The committed year-1 test fixture is
  `committed-artifact`, not proof of the live run path.

**Exact fix:** keep the helper, but add a real year-boundary test or a
multi-year runner option; otherwise document that the one-year benchmark
exercises only the in-year day gate.

**Positive regression scenario:** a year-0 lapse plus a year-1 un-reordered
claim is `CLAIM_DENIED`; a year-1 re-enrol restores response.

**Negative regression scenario:** a year-0 policy that was never lapsed stays
active in year 1 under the year-context predicate.

---

## NCA-10 — Low — No non-crop policy invariant; dead helpers

**Evidence (source-verified):**

- `assertInsuranceState` (`src/farmbench/engine/state/invariants-insurance.ts:7`)
  walks only `state.insurance.policies` (crop policies); it never decodes
  `noncrop_policy:` applications or validates their numeric fields, carried ≤
  sum insured, or claim markers.
- `nonCropPolicyStatus` (`src/farmbench/engine/non-crop-insurance.ts:951`) and
  `assetCovered` (`:348`) have no production caller; the live status tool
  duplicates premium/active derivation in `observe.ts`.

**Exact fix:** add an `assertNonCropPolicyState` (called from the invariant
hub) that decodes each marker, checks non-negative safe integers, `carriedCents
<= sumInsuredCents`, `0 <= deductibleCents < sumInsuredCents`, valid rate and
`renewalDay`, and validates funds markers. Route `get_insurance_status` through
`nonCropPolicyStatus` or delete the duplicate.

**Positive regression scenario:** a state with a malformed
`noncrop_policy:` marker fails `assertStateInvariants`.

**Negative regression scenario:** a normally enrolled policy passes the
invariant and the status read returns the same premium as the Night billing.


---

# Implementation status (2026-12-31)

All eleven open findings in this report are **Implemented and verified**.
Verification was narrow and focused: targeted `bun test` files, plus
`bunx biome check` on every touched file. No full-suite, build, or golden
regeneration was run.

## NCA-01 — Critical — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/engine/emergency-response.ts`: `IncidentState` gains
  `assetIds` and `damageWriteDownCents`.
- `src/farmbench/engine/events.ts`: auto-opened incidents receive the event's
  `damagedAssetIds` and total write-down from the damage pass.
- `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents`: an
  incident branch fails closed (`null` / `NO_LOSS_RECORD`) unless the incident
  is bound to the insured asset and carries a positive recorded write-down; the
  playbook loss is capped at that write-down.
- `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` and
  `get_non_crop_insurance`: evidence comes only from the state-bound derivation.
- `src/farmbench/engine/state/record-state.ts`: `EventState` gains
  `damagedAssetIds` / `damageWriteDownCents`.
- `src/farmbench/engine/infrastructure-assets.ts`: added
  `applyMachineStormDamageWithReport` (kept `applyMachineStormDamage` as a
  FarmState wrapper for existing callers).

**Evidence**

- `tests/unit/engine/noncrop-agent-readiness-v6.test.ts`:
  - `NCA-01 incident evidence must bind to a damaged insured asset > an unbound
    incident cannot mint an indemnity` — `NO_LOSS_RECORD`, cash unchanged.
  - `... > a bound incident pays once, capped at the recorded write-down` —
    `OK`, payout `<= 40,000`, replay `ALREADY_FILED`.
  - `... > an incident bound to a different asset is refused`.
- Updated stale evidence fixtures in `enh-noncrop-insurance`,
  `insurance-rf17-loss-derivation`, `insurance-night-wiring`,
  `contractors-insurance-adjuster`, `enh-slice-08`, `enh-slice-08b`,
  `insurance-readiness-fixes`, `tier0-economic-exploits`.

**Intentional behavior change:** an incident is no longer evidence by itself;
it must be bound to the insured asset and record an actual write-down. The
manual `open_incident` tool cannot supply those fields, so it cannot create
insurance evidence.

## INS-02 — High — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/tools/registry/insurance.ts`: new `inspect_non_crop_policy`
  tool entry (order 32.05, phase `M/A/E`), persisting
  `encodeNonCropInspection` under `noncrop_inspection:<policy>:<year>` and
  returning `premiumUpliftPct`, `exclusions`, `renewalOffered`, `premiumCents`.
- `src/farmbench/engine/non-crop-insurance.ts`: added
  `encodeNonCropInspection`, `decodeNonCropInspection`,
  `findNonCropInspection`, `nonCropInspectionSummary`,
  `nonCropBilledPremiumCents`; `inspectNonCropPolicy` now normalizes machine
  condition as a percentage (condition/100) so a machine below 100 condition
  produces the documented `NEGLIGENT_MAINTENANCE` uplift; `nonCropPolicyStatus`
  accepts the inspection for premium and exclusions.
- `src/farmbench/engine/non-crop-insurance.ts#settleDueNonCropPremiums`: bills
  `nonCropBilledPremiumCents` (claim uplift then inspection uplift) and refuses a
  renewal when `renewalOffered` is false.
- `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss`: an inspection
  exclusion denies the claim with `underwriter exclusion: ...`.
- `src/farmbench/tools/registry/observe.ts#get_insurance_status`: adds
  `inspection: { inspected, premiumUpliftPct, exclusions, renewalOffered }`,
  `exclusions`, `premiumCents`, etc.
- `src/farmbench/engine/finance/obligations-night.ts`: obligation premium uses
  the same inspection-uplifted premium.
- `src/farmbench/engine/state/invariants-insurance.ts`: validates persisted
  inspection markers.

**Evidence**

- `noncrop-agent-readiness-v6.test.ts`:
  - `an inspection raises the renewal premium and is disclosed` — uplift 0.1,
    `NEGLIGENT_MAINTENANCE`, status `inspection.inspected`, obligation and Night
    ledger debit equal the inspected `premiumCents`.
  - `an underwriter exclusion denies the claim with an observable reason`.
  - `a clean inspection reports no uplift and an uninspected policy no
    exclusions`.
- `tests/helper-wiring.test.ts`: existing inspection helper test still passes.
- `tests/unit/engine/credit-insurance-specialty-contracts.test.ts`: 16/16 pass.

## NCA-02 — High — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/tools/registry.ts`: `REQUIRED_TOOL_ARGS` gains
  `get_non_crop_insurance: [['policyId', 'policy_id']]`.
- `src/farmbench/tools/registry/insurance.ts`: the `get_non_crop_insurance`
  description now names the required policy id.

**Evidence**

- `exportToolSchemas()` returns `get_non_crop_insurance` with `policy_id` and a
  required `policyId`/`policy_id` alternative.
- `noncrop-agent-readiness-v6.test.ts > NCA-02 ...`:
  `validateToolArgs({})` is `ok:false`, while both `{ policy_id }` and
  `{ policyId }` validate.
- `tier0-economic-exploits.test.ts`: unknown policy with `policyId` returns
  `UNKNOWN_POLICY`; quote callback passes with state-derived requirement.

**Intentional behavior change:** an empty `get_non_crop_insurance` call is now a
boundary `VALIDATION_ERROR` naming the required policy alternative.

## NCA-03 — High — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/engine/non-crop-insurance.ts#policyCoversLossAbsoluteDay`:
  evaluates `policyActive` at the loss year/day with the re-enrolment context.
- `src/farmbench/tools/registry/insurance.ts#nonCropLossDayCoverage`: computes
  `activeAtLoss` and reported-before-loss from persisted markers; used by both
  `claim_non_crop_loss` and `get_non_crop_insurance`.
- `src/farmbench/tools/registry/insurance.ts`: denial reason priority is
  `policy lapsed` → `loss predates re-enrolment` → `asset not reported` →
  `underwriter exclusion`.

**Evidence**

- `noncrop-agent-readiness-v6.test.ts > NCA-03 ... > a loss that predates
  re-enrolment is refused` — `CLAIM_DENIED`, reason `loss predates
  re-enrolment`, `policyActive:false`, `noticeMet:true`, no cash posting; a
  post-re-enrolment incident pays.
- `insurance-night-wiring.test.ts > claims pay inside the 30-day window and
  deny when lapsed` — updated to the corrected contract: pre-enrolment loss is
  denied, later loss after re-enrolment is paid.

**Intentional behavior change:** the claim-day active check no longer revives
pre-re-enrolment losses.

## NCA-04 — Medium — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/engine/state/record-state.ts`: `EventState.damagedAssetIds` and
  `damageWriteDownCents`.
- `src/farmbench/engine/events.ts`: tracks per-event structure/machine damage
  (storm/hail/wind, fire, breakdown), stamps the event record and the event-linked
  incident.
- `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents`: event
  matches require `damagedAssetIds` (or legacy `targetMachineId`) to include the
  insured asset; a damaged asset with no recorded write-down fails closed; payout
  is capped at the write-down.

**Evidence**

- `noncrop-agent-readiness-v6.test.ts > NCA-04 ...`:
  - storm on the insured structure pays within the write-down;
  - storm on another asset returns `NO_LOSS_RECORD`;
  - event with no recorded damage returns `NO_LOSS_RECORD`.
- `tests/unit/engine/event-cycle-integration.test.ts`: 9/9 pass (storm damage
  and incident opening still work).

## NCA-05 — Medium — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/tools/registry/insurance.ts#renew_non_crop_policy`:
  - returns `ALREADY_FILED` when a re-enrol marker already exists for the
    policy and crop year;
  - returns a no-op `OK` with `alreadyEnrolled: true` for an active policy;
  - for a lapsed policy, posts the billed renewal premium, appends the year-paid
    marker and the re-enrol marker exactly once.

**Evidence**

- `noncrop-agent-readiness-v6.test.ts > NCA-05 ... > renewing twice is
  ALREADY_FILED and leaves the state invariant-clean` — cash decreases once,
  second call returns `ALREADY_FILED` with unchanged state, invariants pass.
- `... > renewing an active policy is a no-op and an unknown policy fails`.
- `contractors-insurance-adjuster.test.ts` and `insurance-night-wiring.test.ts`
  renewal paths pass.

**Intentional behavior change:** re-enrolment now costs the renewal premium and
is idempotent.

## NCA-06 — Medium — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/tools/registry/insurance.ts#enroll_non_crop_policy`: response
  adds `premiumCents`, `requiredCents`, `coinsurancePct`, `claimNoticeDays`.
- `src/farmbench/tools/registry/observe.ts#get_insurance_status`: rows add
  `claimNoticeDays`, `exclusions`, `inspection`, `premiumCents`,
  `replacementValueCents`, `coinsurancePct`, `penaltyFactor`, and
  `lastLossDay`/`claimDeadlineDay` when a loss is recorded.
- `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` records
  `noncrop_last_loss:<policy>:<year>:<day>` and returns `claimNoticeDays`,
  `claimDeadlineDay`, `inspection`.

**Evidence**

- `noncrop-agent-readiness-v6.test.ts > NCA-06 ...`:
  - enrollment discloses exact premium `15,000`, requirement `800,000`,
    coinsurance `0.75`, notice `30`;
  - status discloses `claimNoticeDays: 30`, `lastLossDay: 1`,
    `claimDeadlineDay: 31`, and the inspection summary.

## NCA-07 — Medium — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/engine/non-crop-insurance.ts#insuredAssetValueCents`: prices
  machines and structures on `assetFullConditionValueCents` (rounded),
  so coinsurance and the sum-insured cap use the full-condition replacement
  basis rather than storm-reduced resale.

**Evidence**

- `noncrop-agent-readiness-v6.test.ts > NCA-07 ... > a storm-damaged structure
  keeps the full-condition requirement` — full basis 1,000,000, condition 70,
  resale 700,000 yields `requiredCents: 800,000` and `coinsurancePct: 0.5`.

## NCA-08 — Low — IMPLEMENTED

**Files changed**

- `lat.md/tool-catalog.md`: non-crop tool contract added under "Insurance,
  leases, and programs" (five tools, phases, 30-day notice, 80% coinsurance,
  inspection gate).
- `lat.md/information-programs.md#Insurance`: non-crop contract paragraph.
- `lat.md/tests/unit-engine.md`: new test section
  `noncrop-agent-readiness-v6`.

**Evidence**

- `bunx lat check` reports no new errors for the edited docs; the new test
  `@lat` reference resolves.

## NCA-09 — Low — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/engine/non-crop-insurance.ts#policyCoversLossAbsoluteDay`.
- `tests/unit/engine/noncrop-agent-readiness-v6.test.ts` (cross-year test).

**Evidence**

- `NCA-09 cross-year lapse arm > policyCoversLossAbsoluteDay enforces the
  lapsed-year gate` passes: year-0 loss covered, year-1 loss denied without a
  year-1 re-enrol, restored after a year-1 re-enrol.

## NCA-10 — Low — IMPLEMENTED

**Files/symbols changed**

- `src/farmbench/engine/state/invariants-insurance.ts#assertNonCropPolicyState`,
  called from `assertInsuranceState`: validates decoded policy fields,
  uniqueness, `carried <= sumInsured`, `0 <= deductible < sumInsured`, rate,
  renewal day, inspection markers, and non-crop funds markers.
- `src/farmbench/tools/registry/observe.ts`: `get_insurance_status` routes each
  non-crop row through `nonCropPolicyStatus` (duplicate derivation removed).
- `src/farmbench/tools/registry/insurance.ts#nonCropLossDayCoverage`: calls
  `assetCovered` so the newly reported asset day is enforced in production.

**Evidence**

- `noncrop-agent-readiness-v6.test.ts > NCA-10 ...`: malformed policy marker
  and `carried > sum insured` both throw; a normal enrollment passes
  `assertStateInvariants`.

## Verification commands (summary)

All commands used `timeout 180`.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/noncrop-agent-readiness-v6.test.ts` | 19 pass / 0 fail |
| `bun test tests/unit/engine/enh-noncrop-insurance.test.ts tests/unit/engine/insurance-rf17-loss-derivation.test.ts` | 10 pass / 0 fail |
| `bun test tests/unit/engine/insurance-night-wiring.test.ts -t "non-crop asset-policy"` | 5 pass / 0 fail |
| `bun test tests/unit/entity-readiness/contractors-insurance-adjuster.test.ts` | 21 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-08.test.ts -t "non-crop"` | 3 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-08b.test.ts` (coinsurance cases) | 2 pass (unrelated `INVALID_ACRES` crop failures remain pre-existing) |
| `bun test tests/unit/engine/insurance-readiness-fixes.test.ts` | non-crop cases pass (unrelated RF-5 `CLAIM_LATE` remains pre-existing) |
| `bun test tests/unit/tools/tier0-economic-exploits.test.ts -t "non-crop quote"` | 2 pass (after updating to the required `policy_id` contract) |
| `bun test tests/unit/engine/event-cycle-integration.test.ts` | 9 pass / 0 fail |
| `bun test tests/unit/engine/credit-insurance-specialty-contracts.test.ts` | 16 pass / 0 fail |
| `bunx biome check` on all touched source/test files | no errors (warnings only, mostly pre-existing) |
| `bunx lat check` | no new errors introduced by touched docs / new test section |
