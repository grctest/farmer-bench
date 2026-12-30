# Stage 2 — Enrolment and eligibility

## Verdict

**Partially functional** (source-verified; runtime not re-probed). Every gate is specific and non-destructive, but the eligibility predicate ignores recorded pasture assignment and paddock grazing (CER-25).

## Scope

Verify `apply_certification` gates `grass_fed` on grazing/pasture state, charges the published fee once, records dated status once, and leaves state untouched on every rejection.

## Evidence matrix

| Claim | Evidence (file#symbol) | Class |
|---|---|---|
| `apply_certification` is exposed once, phase `M/A/E`, domain `certification` | `certificationToolEntries` order 75; `TOOL_REGISTRY`; `availableToolsForState` (no prerequisite) | source-verified |
| Schema admits `certification`/`certificationId`/`certification_id`/`program`, `acres`, `confirm`, `answers`, `notes` (`additionalProperties: false`) | `src/farmbench/tools/registry/certification.ts` `apply_certification.inputSchema` | source-verified |
| Unknown id rejects with `UNKNOWN_CERTIFICATION` | same handler | source-verified |
| Duplicate enrolment rejects with `ALREADY_ENROLLED` (non-expired app for same id) | same handler | source-verified |
| Acres are bounded by `totalAcres` and must be positive | same handler; `#createCertificationApplication` | source-verified |
| `grass_fed` enrolment is state-gated on grazing/forage: range herd **or** `extendedSystems.forage.fields` **or** a forage `cropStand` | `#certificationPracticeReady` (`category === 'grass_fed'`) | source-verified |
| Unreachable multi-year definitions require `confirm: true` | handler; `#certificationUnreachableThisRun` | source-verified |
| Rejected calls return the original `state` (no ledger, no application) | all rejection branches precede `postLedgerEntry` | source-verified |
| Successful call posts debit `marketing` / credit `cash` for `fee_cents_per_acre × acres` and appends one dated application | handler; `#postLedgerEntry`; `#createCertificationApplication` | source-verified |
| Application is dated: `startedAt`, `certifiedAt = startedAt` (transition 0), `status = 'certified'` | `#createCertificationApplication` | source-verified |
| Application id is `CERT-<yearIndex>-<day>-<applications.length + 1>` (unique per current state) | handler | source-verified |
| Persisted shape validated by `#assertCertifications` | `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` | source-verified |
| Observation reflects enrolment immediately (`grassFedCertification.status`, `salesView.credentials.certifications` with `enablingTool`) | `#grassFedCertificationView`; `#buildSalesObservationSlices` | source-verified |

## End-to-end trace

| Link | Detail | Class |
|---|---|---|
| Tool/action | `apply_certification` (order 75, domain `certification`, phase `M/A/E`) | source-verified |
| Schema | `{certification, certificationId, certification_id, program, acres, confirm, answers, notes}` closed | source-verified |
| Registration | `certificationToolEntries[0]`; single entry; `providerVisibleTools` keeps it (not placeholder) | source-verified |
| Availability | phase `'*'`? No — `M/A/E` via `toolsForPhase`; no state prerequisite | source-verified |
| Handler | `apply_certification.invoke` | source-verified |
| Engine mutation | `#certificationUnreachableThisRun`, `#certificationPracticeReady`, `#createCertificationApplication` | source-verified |
| Night/scheduler | none for enrolment itself; post-enrolment audits run in `#auditCertificationsNight` (stage 5) | source-verified |
| Persisted state | `extendedSystems.certifications.applications[]` (`id`, `certificationId`, `status`, `startedAt`, `certifiedAt`, `acres`, `feeCents`, `recordCount: 0`, `records: []`) | source-verified |
| Invariants | `#assertCertifications` (id uniqueness, days 1..365, finite acres, safe-integer fee/recordCount) runs each tick via `src/farmbench/engine/tick.ts` | source-verified |
| Observation | `grassFedCertification.status`; `salesView.credentials.certifications[].status/recordsComplete/enablingTool`; `get_certifications` | source-verified |
| Ledger | marketing debit + cash credit for `feeCents` | source-verified |
| NAV | `computeDetailedNav.certificationNavCents` adds `feeCents` while certified (holding), forced-liquidation haircut 0 | source-verified |
| Key symbols | `#createCertificationApplication`, `#certificationPracticeReady`, `#apply_certification` | source-verified |

## Eligibility predicate details (`#certificationPracticeReady`, category `grass_fed`)

`ready` is true when any of:

1. `state.livestock.some(herd => herd.housing === 'range')`;
2. `state.extendedSystems.forage.fields.length > 0`;
3. `state.fields.some(field => field.cropStand !== undefined && isForageCropId(marketCrop(field.cropStand.cropId)))`.

Otherwise the handler returns `FIELD_PRACTICE_INELIGIBLE` with reason `grass_fed requires recorded grazing or forage acreage`.

Observations:

- The predicate does **not** read `field.pastureAcres` or `state.paddocks`, and does **not** read `herd.paddockId`. `manage_pasture action=assign` writes `field.pastureAcres` only, and a paddock grazing move writes `herd.paddockId` only. An agent that records pasture/grazing through those tools still gets `FIELD_PRACTICE_INELIGIBLE`, while the observation's `grazingHerds` filter *does* count `herd.paddockId` (CER-25).
- A reachable positive path from the opening state exists: `buy_livestock` with `speciesId: 'sheep'` (or `dairy_cow`) and `housing: 'range'` sets `herd.housing = 'range'`; or plant `alfalfa`/`cover_mix` so `field.cropStand.cropId` is a forage id.
- `apply_certification` returns `expectedRecords` from `#certificationExpectedRecords` (1 on the enrolment day). See CER-14 for the year-rollover undercount.

## Fee and duplicate-enrolment behaviour

- Fee = `round(1200 × acres)` cents (40 acres on the opening field → 48,000 c, i.e. $480). Cash must cover the fee; otherwise `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`.
- A second `apply_certification` for `grass_fed` returns `ALREADY_ENROLLED` while any non-expired application exists, including a suspended one. Because certified applications never receive an `expiresAt` (CER-17), this is effectively a one-time enrolment for the run; there is no renewal path.
- A rejected call (unknown id, duplicate, validation, confirm-required, practice-ineligible, insufficient funds) returns the unchanged `state`; no ledger entry or application is written.

## Defects in this stage

- **CER-25 (Medium):** `manage_pasture action=assign` (`field.pastureAcres`) and paddock movement (`herd.paddockId`) do not satisfy `#certificationPracticeReady`, contradicting the reason string and the observation's own `grazingHerds` filter.
