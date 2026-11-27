# Findings and fixes — certification auditor

Severity: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Counts: **Critical 0 / High 4 / Medium 7 / Low 3**. Every finding is **source-verified** against the current tree; **none was runtime-probed**. Historical IDs are retained for continuity only — their prior status is **historical**, never used to establish current status.

---

## CA-01 — High — Night audit runs with only the fallback definition (CE-12 lineage, re-opened as REGRESSED-PARTIAL)

**Claim.** The Night hook is wired, but it receives an empty catalog, so five of the six programs are never night-audited and their published probabilities (25/20/20/10/15) never shape Night risk. The Night pass also never writes `lastAuditYearIndex`/`lastAuditPassed`.

**Evidence.** `src/farmbench/engine/finance/lending-night.ts:119-126` calls `auditCertificationsNight({ definitions: certificationsWithTransitional([]), ... })`; `certificationsWithTransitional([])` at `src/farmbench/engine/certifications.ts:123-132` returns only `ORGANIC_TRANSITIONAL_DEFINITION` (`:23-35`); `activeCertifications:165-169` skips applications whose `certificationId` has no definition. Live chain: `finance-system.ts:137` → `lending-night.ts:94` → `certifications.ts:279` → `certificationAuditFires:239`. Source-verified; runtime not re-probed.

**Exact fix.** In `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight:121`, pass the catalog definitions: `definitions: certificationsWithTransitional(ctx.catalog?.certifications?.certifications ?? [])`, threading the catalog through `FinanceNightContext` / `FinanceSystemOptions` (`finance-system.ts:65-71,99-107`). In `certifications.ts#auditCertificationsNight:325-335`, also write `lastAuditYearIndex`/`lastAuditPassed` on each audited application.

**Positive regression.** 2-year run, enroll `welfare_certified` with zero records, force the seeded draw to fire: at Night the application is suspended, a `certification_fraud` violation is recorded and `lastAuditPassed=false` is observable via `get_certifications`.

**Negative regression.** Same setup with the empty-definition call: no suspension and no `lastAudit*` fields for `welfare_certified`; only `organic_transitional` can be suspended at Night.

---

## CA-02 — High — Sale-time audit mutates certification before the sale is accepted

**Claim.** Incomplete-record audit consequences (suspension, fraud violation, premium-withheld notice) are applied even when the sale is subsequently rejected, so a rejected sale corrupts certification state.

**Evidence.** `resolveCertificationSale` runs at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:269-277` before the `ELEVATOR_REJECTED` gate at `:304-315`; at `src/farmbench/tools/registry/market-channels.ts:651-659` before the `INSUFFICIENT_FUNDS` gate at `:680-685`; at `src/farmbench/tools/livestock/registry-livestock-sales.ts:532-540` before its residue/cooler/inventory gates (`:684,768,799,843`). The dispatcher commits `result.state` for non-OK results (`src/farmbench/runner/dispatcher.ts:1439-1459`). Source-verified; runtime not re-probed.

**Exact fix.** Split `resolveCertificationSale` into a pure preview (`commit:false`) and a commit step. Move evaluation in all three sale handlers to after every acceptance gate; call the commit form only immediately before the successful `sellSpotLot` posting. Alternatively, have rejected handlers return the pre-audit `state` snapshot.

**Positive regression.** Enroll `organic_transitional`, file zero records, select a severely wet lot so `sell_spot` returns `ELEVATOR_REJECTED`: certification status stays `certified`, no violation, no notice.

**Negative regression.** Same setup but accepted sale with an audit hit: status becomes `suspended`, premium is 0, and the fraud violation is recorded.

---

## CA-03 — High — "Records complete" is a self-reported counter with no work evidence

**Claim.** Two `log_certification_record` calls instantly satisfy `organic_transitional`'s record requirement; no field work, animal record or dated evidence is checked, so audit risk can be nullified for free and the advertised record-keeping relationship is not simulated.

**Evidence.** `src/farmbench/engine/certifications.ts#recordCertificationPractice:390-408` only increments `recordCount`; `#certificationRecordsComplete:226-236` compares that integer to `#certificationExpectedRecords:208-223`; the tool at `src/farmbench/tools/registry/certification.ts:170-204` accepts only `applicationId`. Both audit paths skip complete records (`certifications.ts:310-313`, `:563-566`). Source-verified; runtime not re-probed.

**Exact fix.** Add a bounded `records: readonly { fieldId?, herdId?, day, yearIndex, kind }[]` seam to `CertificationApplicationState` (`engine/state/compliance-state.ts:10-25`), have `recordCertificationPractice` accept and validate a completed field/herd operation id from state, make `certificationRecordsComplete` verify dated coverage per year, and migrate `assertCertifications` (`invariants-extra.ts:672-704`) to bound the list.

**Positive regression.** File a completed spray/plant record with `fieldId` and date; `get_certifications` shows `recordsComplete:true` and the seeded audit skips the application.

**Negative regression.** Two bare `log_certification_record` calls with no work reference leave `recordsComplete:false`, withhold the premium and permit suspension on an audit hit.

---

## CA-04 — High — Caller-chosen acres decouple fee from premium (economically exploitable)

**Claim.** Enrollment accepts any positive `acres` up to total field acres and charges `fee_cents_per_acre * acres`, while the percentage premium applies to the entire sale regardless of `application.acres`. A near-zero-acre enrollment buys the full premium.

**Evidence.** `src/farmbench/tools/registry/certification.ts:81-96` (`numberArg(input,'acres',totalAcres)` with only `0 < acres <= totalAcres`), fee `createCertificationApplication:360-365`; premium path `certificationPremiumPct:182-205` and sale multipliers `markets-tool-sell-spot.ts:437`, `market-channels.ts:676`, `registry-livestock-sales.ts:747` never read `acres`. Source-verified; runtime not re-probed.

**Exact fix.** In `registry/certification.ts#apply_certification:81-96`, derive acres from state (the crop's planted/owned acres) or enforce a published minimum; in `certifications.ts#resolveCertificationSale:547-559`, cap the paid premium by `min(1, application.acres / saleAcres)` and return the capped rate; add `acres`/`saleAcres` to the outcome for observability.

**Positive regression.** Enroll 1 acre on a 100-acre farm and sell 100 bu: premium applies to at most 1 bu-equivalent of value.

**Negative regression.** Enroll at 0.001 acres for a 2¢ fee and sell 100 bu: no premium, or a rejection code explaining the acres mismatch.

---

## CA-05 — Medium — Audit probability and record burden are invisible before enrollment

**Claim.** `get_certifications.availablePrograms` omits `audit_probability_pct` and `annual_record_requirement`, so an agent cannot price risk or plan records from the public read despite the design docs treating those terms as decision-critical.

**Evidence.** `src/farmbench/tools/registry/certification.ts:225-232` exposes only `id,name,category,transitionYears,premiumPct,feeCentsPerAcre`; the terms exist at `src/farmbench/catalog/data/certifications/certifications.json:9-12` etc. and are validated at `catalog/schemas.ts:355-358`, but no tool/observation reader emits them. Source-verified; runtime not re-probed.

**Exact fix.** Add `auditProbabilityPct: definition.audit_probability_pct` and `annualRecordRequirement: definition.annual_record_requirement` to `availablePrograms` in `registry/certification.ts#get_certifications:225-232`; add them to the `apply_certification` description.

**Positive regression.** `get_certifications` on a fresh farm lists organic with `auditProbabilityPct:25` and `annualRecordRequirement:1`.

**Negative regression.** No read tool returns a numeric audit probability; only the catalog JSON contains it.

---

## CA-06 — Medium — Stored vs derived status and a misleading reinstatement deadline

**Claim.** Observation and the opportunity list show raw `application.status`, which never reflects a completed transition or an expired suspension; the `certification_reinstatement` deadline is dated at the suspension end and carries no enabling tool even though `reinstate_certification` is callable immediately.

**Evidence.** `src/farmbench/engine/observe-views.ts:634-644` maps `application.status` directly; `profit-opportunities.ts:511-516` does the same; derived truth is `certificationStatus` (`certifications.ts:63-89`). `observe-alerts.ts:438-446` pushes the reinstatement deadline with no `enablingTool` argument; the gate in `compliance.ts:950-965` has no time check, and `certificationDaysUntilReinstatement:107-120` is reported but not enforced. Source-verified; runtime not re-probed.

**Exact fix.** In `observe-views.ts:634-644` and `profit-opportunities.ts:511-516`, compute status through `certificationStatus(application, definition, clock)`. In `observe-alerts.ts:438-446`, pass `'reinstate_certification'` as `enablingTool` and date the deadline at the current clock (or remove the deadline and emit an actionable alert instead).

**Positive regression.** At year 1 day 1 with a 1-year program, observation reports `certified` and the reinstatement alert names `reinstate_certification`.

**Negative regression.** Application stored as `applying`/`suspended` is shown as such past its transition/suspension end, with no enabling tool on the deadline.

---

## CA-07 — Medium — Catalog descriptions are not enforced (universal `crop_ids` and standing claims)

**Claim.** All six programs declare `crop_ids:['*']`, so `certificationCoversCrop` lets any program pay on any product or outlet; `local_csa`'s "premium depends on direct channels" and `pollinator_friendly`'s "apiary standing" have no live caller.

**Evidence.** `certifications.json:13,26,39,52,65,78` and `certificationCoversCrop:143-150`; `cropId: productId` for livestock sales (`tools/livestock/registry-livestock-sales.ts:535`); no `pollinator_friendly` references outside catalog/schema/definition (grep). No certification reference in `engine/buyer-standing.ts` or `engine/reputation.ts`. Source-verified; runtime not re-probed.

**Exact fix.** Set program-specific `crop_ids` in `catalog/data/certifications/certifications.json`, add an `outlet` argument to `resolveCertificationSale:514-527` and gate `local_csa` to `requires_certification` channels; either implement a state-derived apiary-standing delta with a live caller or correct the catalog description.

**Positive regression.** `local_csa` premium pays only on the `requires_certification` direct channel; `welfare_certified` pays on livestock products only.

**Negative regression.** An `organic` crop certification pays a premium on `milk` through `sell_product`, or on a spot grain sale with no direct-channel constraint.

---

## CA-08 — Medium — Fraud fine is probabilistic and capped at cash

**Claim.** A caught false claim produces suspension and a violation, but the advertised fine only arrives through a ~10% nightly lottery and is capped at cash on hand; a Night-recorded violation is also fined no earlier than the next Night.

**Evidence.** `INSPECTION_FINE_CENTS.certification_fraud = 50000` (`engine/compliance.ts:769`), `recordViolation:814-832`; `finance/compliance-night.ts:40-66` draws at `inspectionProbability` and uses `Math.min(Math.max(0,cash), fine)`. `inspectionLotteryNight` runs at `finance-system.ts:129`, before `settlementSweepsNight:137` records the Night audit violation. Source-verified; runtime not re-probed.

**Exact fix.** Post a deterministic `CERTIFICATION_FRAUD` fine through `postLedgerEntry` inside `resolveCertificationSale`/`auditCertificationsNight` (bounded by available cash with a payable residue if needed), or reorder `settlementSweepsNight` before `inspectionLotteryNight` and document the fine as probabilistic in the tool description.

**Positive regression.** A caught false claim posts a single balanced fine entry in the same tick as the suspension.

**Negative regression.** With cash 0, no fine is ever posted and the violation remains un-inspected indefinitely.

---

## CA-09 — Medium — `compile_audit_packet` bypasses the seeded audit probability

**Claim.** The labor-domain tool runs a deterministic inspection that suspends every incomplete active claim, so an agent has a de-facto inspector with no booking step and no seeded draw — contrary to "audits are seeded, not booked".

**Evidence.** `src/farmbench/tools/registry/labor.ts#compile_audit_packet:1343-1394` calls `applyCertificationInspection` (`engine/labour-management.ts:422-449`) which suspends unconditionally at `:439-448`; no `certificationAuditFires` call in that path. Source-verified; runtime not re-probed.

**Exact fix.** Route `applyCertificationInspection` through `certificationAuditFires` with the session seed, or make `compile_audit_packet` strictly read-only (`enforceInspection:false` only) and document a separate deterministic compliance-inspection domain.

**Positive regression.** With `enforceInspection:true`, a seeded draw decides suspension and the returned data includes the draw result.

**Negative regression.** The tool suspends every incomplete application regardless of the published 35%/25%/... probability.

---

## CA-13 — Medium — `settle_elevator` never consumes certification status

**Claim.** Three crop/livestock sale outlets call `resolveCertificationSale`, but `settle_elevator` does not, so the certified premium is outlet-dependent and the "every sale outlet sees the same certification status" invariant is not met (no double-claim, but a lost premium and an unaudited outlet).

**Evidence.** Call sites at `markets-tool-sell-spot.ts:269`, `market-channels.ts:651`, `registry-livestock-sales.ts:532`; no call in `src/farmbench/tools/registry/logistics.ts:936-1631`, where lot settlement uses `realized.realizedPriceCentsPerBu` (`:1041`) and standing (`:1044`). Source-verified; runtime not re-probed.

**Exact fix.** In `logistics.ts#settle_elevator`, call `resolveCertificationSale` with catalog definitions, seed, clock and `recordViolation` after the queue/moisture gates and before `sellSpotLot`; apply the returned premium once to the settled price and forward the outcome fields.

**Positive regression.** A certified `organic_transitional` lot settled through `settle_elevator` earns the same 9% premium as `sell_spot`.

**Negative regression.** The same lot settled through `settle_elevator` earns 0% while `sell_spot` earns 9%.

---

## CA-14 — Medium — Withheld-premium reason IDs are dropped from sale results (CE-8 lineage)

**Claim.** The engine emits a specific `CERTIFICATION_PREMIUM_WITHHELD` notice with the incomplete/suspended application IDs, but sale result data forwards only the numeric premium and a boolean fraud flag, so structured recovery information is lost at the tool boundary.

**Evidence.** `certifications.ts:591-613` builds `recordsIncompleteApplicationIds`/`suspendedApplicationIds` and the notice; `market-channels.ts:770-771` and `markets-tool-sell-spot.ts:620-621` forward only `certificationPremiumPct`/`certificationFraudCaught`. Source-verified; runtime not re-probed.

**Exact fix.** Forward `premiumWithheldReason`, `recordsIncompleteApplicationIds` and `suspendedApplicationIds` from `CertificationSaleOutcome` into each sale tool's `data` payload.

**Positive regression.** A sale with incomplete records returns a result naming the exact application ids and the enabling tool `log_certification_record`.

**Negative regression.** The agent sees only `certificationPremiumPct:0` with no application ids.

---

## CA-10 — Low — `scoreFarmRun` has no certification bucket

**Claim.** Certification status, transition progress and reinstatement liability are not scored; only the cash effects of fees/premiums reach NAV, contrary to the audit's stage-10 expectation.

**Evidence.** grep of `certif` in `src/farmbench/engine/scoring.ts` = 0; `scoreFarmRun:813`, `computeNav:635`, `computeDetailedNav`/`environmentalQualityBreakdown` contain no certification seam. Source-verified; runtime not re-probed.

**Exact fix.** Add a signed, neutral-when-absent `certificationNavCents` bucket in `scoring.ts#computeDetailedNav`, derived from active certifications (`certifications.ts#activeCertifications:153`) minus any pending reinstatement liability, and include it in `reconcileNavBreakdown`.

**Positive regression.** Two otherwise identical farms differing only by a certified application produce different detailed NAVs by the published bucket.

**Negative regression.** Both farms score identically whenever certification state is the only difference.

---

## CA-11 — Low — `transition_completion` deadline is misdated and names the wrong tool

**Claim.** For `organic_transitional` the deadline is dated at `startedAt` (the enrollment day) and its enabling tool is `file_report`, not `log_certification_record`.

**Evidence.** `src/farmbench/engine/observe-alerts.ts:665-680` pushes `transition_completion` with `application.startedAt.yearIndex/day` and `'file_report'`; the real transition date is `startedAt + transition_years*365` (`certifications.ts:83-88`). Source-verified; runtime not re-probed.

**Exact fix.** In `namedDeadlines`, compute the due date from `application.certifiedAt ?? startedAt` and pass `'log_certification_record'` as `enablingTool`.

**Positive regression.** A newly enrolled `organic_transitional` application shows a current-day `transition_completion` deadline naming `log_certification_record`.

**Negative regression.** The deadline is dated to the enrollment day with `file_report`.

---

## CA-12 — Low — No `hire_inspector` tool: discovery gap to document, not to invent

**Claim.** There is no inspector-booking tool and no shadow registration; audits are seeded. This matches the design intent but is a discovery gap for an auditor persona that expects a bookable counterparty.

**Evidence.** grep of `src/` for `hire_inspector` returns zero matches; seeded draw at `certificationAuditFires:239-258`; the only tool that explicitly forces inspection is `compile_audit_packet` (CA-09). Source-verified; runtime not re-probed.

**Exact fix.** Do **not** add a booking tool. Clarify the `apply_certification`/`get_certifications` descriptions and the certification domain documentation that audits are seeded and non-bookable; add a discovery-only read of audit terms (CA-05) if needed.

**Positive regression.** Provider-visible tool list contains no inspector-booking action and the certification descriptions state audits are seeded.

**Negative regression.** A shadow or placeholder `hire_inspector` entry appears, or the descriptions imply an audit can be scheduled.

---

## Fix order

1. `CA-02` — stop rejected sales from corrupting certification state.
2. `CA-01` — pass catalog definitions to the Night audit and write audit history.
3. `CA-04` — tie premium to enrolled acres or derive acres from state.
4. `CA-03` — bind records to real work.
5. `CA-13`, `CA-05`, `CA-06`, `CA-07`, `CA-08`, `CA-09`, `CA-14`.
6. `CA-10`, `CA-11`, `CA-12`.
