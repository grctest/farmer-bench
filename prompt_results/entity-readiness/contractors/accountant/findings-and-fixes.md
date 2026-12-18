# Findings and fixes — `accountant`

**Evidence:** source-verified from current source. No tests or probes were run; every regression scenario is proposed, not executed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening (`standard`, cash 10,000,000¢, operating line 5,000,000¢), horizon 365 days.
**Severity counts:** Critical 1 · High 4 · Medium 7 · Low 8.

---

## ACC-C1 — Two accountant replies on one Night append duplicate tax markers and fail the Night tick (Critical)

- **Evidence (source-verified).** `src/farmbench/engine/consultation.ts#advanceConsultationNight` builds `taxDeliverables` inside the per-request map from the same pre-resolution `state` (lines 644–686), then collects `taxKeys` from every newly due request (731–733) and filters them only against `existingApplications` and `addedProjectionKeys` (734–738), never against each other. The keys are appended at 739–748. Two accountant requests resolved on the same Night therefore yield `tax_election:<year>:<class>` twice (guaranteed, because both read the same election) and usually `tax_filed:<year>:<income>:<deductions>:<prepaid>` twice. `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (1970–2008) rejects duplicate application strings, and `src/farmbench/engine/tick.ts#runTick` (109–118) throws during the Night tick. The throw happens in the dispatcher's phase advance (`src/farmbench/runner/dispatcher.ts#invokeToolCore`, 1651–1691), outside the handler try/catch (1536–1574), and the provider session classifies it as `harness_error` (`src/farmbench/providers/session.ts`, 1209–1260).
- **Exact fix.** In `advanceConsultationNight`, replace the `taxKeys`/`addedTaxKeys` block with one accumulator seeded from the already-present keys:
  ```ts
  const seen = new Set([...existingApplications, ...addedProjectionKeys]);
  const addedTaxKeys: string[] = [];
  for (const key of taxKeys) {
    if (seen.has(key)) continue;
    seen.add(key);
    addedTaxKeys.push(key);
  }
  ```
  Equivalently, resolve requests one at a time, folding the returned state so each reply sees the previous reply's markers. If ACC-H1/ACC-H3 are fixed by removing the tax markers, this duplicate source disappears with them; the guard is still the minimal fix.
- **Positive regression.** Build the opening state, book two accountant consults on day 1 with different briefs, set the clock to Night of day 6, call `advanceConsultationNight` once, then `assertStateInvariants(next)` must not throw and `next.programsState.applications` must contain no duplicates.
- **Negative regression.** A single accountant consult resolved on Night 6 still writes exactly one election marker and one filing marker and passes `assertStateInvariants`.

---

## ACC-H1 — The accountant's filing marker bypasses the tax settlement loop and permanently blocks `file_tax_return` (High)

- **Evidence (source-verified).** `consultation.ts` (662–686) writes the canonical `${TAX_FILED_PREFIX}<year>:<income>:<deductions>:<prepaidApplied>` marker, where `prepaidApplied` is actually `min(incomeCents, deductionsCents)` (669), not prepaid tax. `src/farmbench/tools/registry/finance-tax.ts#file_tax_return` refuses the year when that marker exists (181–194) but it is the only path that applies prepayments, pays the net tax, writes `finance.taxLastFiled` and marks capital gains assessed (263–355). The Night penalty path parses the marker and can post a real cash penalty (`src/farmbench/engine/tax.ts#postUnderpaymentPenalty`, 816–894, called from `finance/lending-night.ts#settlementSweepsNight`, 127). `get_observation` still reports `filedThisYear:false` because it reads `taxLastFiled` (`src/farmbench/engine/observe-views.ts`, 5827), and `profit-opportunities` keeps recommending a filing (`profit-opportunities.ts`, 725–730, 800–804).
- **Exact fix.** Do not write `TAX_FILED_PREFIX` from `advanceConsultationNight`. Persist an advisory artifact instead, e.g. `ConsultationDeliverable.kind = 'tax_return_prepared'` with `documentKey = 'tax_prepared:<year>:<consultId>'`, and let `file_tax_return` consume it as evidence (for example to reduce the unsupported-deduction risk or require it for a clean filing). If the accountant is meant to file, extract the settlement body of `file_tax_return` into a shared `settleTaxReturn(state, clock, source)` and call it from both paths, keeping the day-300 window, prepayment application, `taxLastFiled`, capital-gains assessment and insufficient-funds refusal. Delete the `prepaidApplied` mislabel either way.
- **Positive regression.** Resolve an accountant consult on day 10: `applications` contains no `tax_filed:` marker; `file_tax_return` on day 300 returns `OK`, pays the tax, sets `taxLastFiled` and the observation reports `filedThisYear:true`.
- **Negative regression.** File a real return first, then resolve an accountant reply: no second tax marker is written, no second tax payment is posted, and the underpayment path does not re-price the year.

---

## ACC-H2 — Projection freshness and basis year are not enforced at the lender gate (High)

- **Evidence (source-verified).** `consultation.ts#resolveProjectionArtifact` (1711–1732) checks specialist, topic, resolved suggestion, deliverable kind/key and quality only; it never checks `consultationIsFresh`, `expiresYearIndex/Day`, `basisYearIndex` or reply age. `finance-credit.ts#file_lender_package` (636–667) accepts it and re-stamps the artifact with the current year (672–682). Meanwhile `consultationAlerts` hides stale advice (1481–1500) except the union-rep expired card (1501–1519), so a stale projection disappears from observation while still satisfying the gate.
- **Exact fix.** In `resolveProjectionArtifact`, require `consultationIsFresh(request, state.clock)` and `request.deliverable.basisYearIndex === state.clock.yearIndex` (or document an explicit carry window), returning a structured reason. In `file_lender_package`, map a stale artifact to `MISSING_DOCUMENT` with `reason:'cash_flow_projection stale'` and `enablingTool:'manage_consultation'`. Apply the same check to `verifiedProjectionDocumentKeys` or delete it (ACC-L8).
- **Positive regression.** Projection resolved on day 10 (expiry ≈ day 105), file on day 200 → `MISSING_DOCUMENT` with a stale reason and no application marker written.
- **Negative regression.** Projection resolved on day 10, file on day 50 with the other documents → `OK` and `verifiedProjection:true`.

---

## ACC-H3 — The accountant's election marker pre-empts `set_tax_election` and changes the tax asset class without validation (High)

- **Evidence (source-verified).** `consultation.ts` (670–686) appends `tax_election:<year>:<class>` to `applications`; `class` comes from `taxElectionState(state)` and defaults to `machinery` (`tax.ts`, 168–212). `tax.ts#applyTaxElection` refuses any election in a year that already has that prefix (336–344), and `recordedTaxElectionAssetClass` reads the last marker for later computations (168–180). The Night depreciation pass runs earlier in the same Night (`finance-system.ts`, 160 vs 184) and is once per year, so the marker cannot change this year's depreciation, while it can still change later reads. No basis check is performed before writing it.
- **Exact fix.** Stop writing the authoritative `tax_election:` marker. Persist a recommendation (e.g., `tax_election_advice:<year>:<class>` or a `tax_election_recommendation` deliverable) and let `set_tax_election` optionally consume the consultation id as validated evidence. If an authoritative election is intended, call `applyTaxElection` (which enforces class, basis and once-per-year) instead of appending the raw marker.
- **Positive regression.** Resolve an accountant reply on day 6: `applications` has no `tax_election:` marker; `set_tax_election({assetClass:'equipment'})` returns `OK` and `recordedTaxElectionAssetClass` is `equipment`.
- **Negative regression.** Call `set_tax_election` twice in one year: the second returns `ALREADY_ELECTED` as a domain rejection, with no state change and no harness fault.

---

## ACC-H4 — `set_tax_election` returns unregistered result codes, which the dispatcher reports as `HARNESS_ERROR` (High)

- **Evidence (source-verified).** `tax.ts#applyTaxElection` returns `NO_BASIS`, `INVALID_ASSET_CLASS`, `ALREADY_ELECTED` or `UNSUPPORTED_ELECTION` (290–302, 331–358); `registry/finance-tax.ts#set_tax_election` forwards them verbatim (132–142). None is in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (grep finds no `ELECTED`/`NO_BASIS`/`UNSUPPORTED_ELECTION`), and `dispatcher.ts#invokeToolCore` turns an unregistered handler code into `HARNESS_ERROR` and records a harness fault (1575–1588). ACC-H3 makes `ALREADY_ELECTED` the expected outcome after an accountant reply; `NO_BASIS` is reachable on the first election of a young farm.
- **Exact fix.** Add the four codes to `TOOL_RESULT_CODES` in `tool-codes.ts` (and `SECOND_OPINION_REQUIRED`, returned by `applyNutritionistAdvice`), or map them in the handlers to registered canonical codes (`VALIDATION_ERROR` with a `reason`, `PRECONDITION_FAILED`). Add a boundary test asserting every code a handler can return is known.
- **Positive regression.** `set_tax_election` on a farm with no purchase basis returns `NO_BASIS`, `isKnownToolCode(code)` is true and `toolStatusForCode(code)` is a rejection, not a harness error.
- **Negative regression.** A deliberately unregistered handler code still produces `HARNESS_ERROR`, so the boundary check is not weakened.

---

## ACC-M1 — Finance advice points the agent at crop tools (Medium)

- **Evidence (source-verified).** `consultation.ts#consultEnablingTool` (1186–1199) maps every non-health topic through the crop-oriented suggestion table: `change_plan → record_crop_plan`, `investigate → scout_field`, `treat → spray_field`. The accountant's suggestion is `change_plan` exactly when the projection shows negative net cash flow (687–692), so the alert tells the agent to record a crop plan.
- **Exact fix.** Add a topic-aware mapping for `finance` (for example `investigate|treat → get_finance_status`, `change_plan → get_finance_status` or `borrow_operating_line`, `no_action → none`) and keep the crop mapping for `crop`. Validate every returned name against the registry as `noticeEnablingTool` does.
- **Positive regression.** An accountant reply with negative `cashFlow.netCents` yields `suggestion:'change_plan'` and an `enablingTool` that is a registered finance tool.
- **Negative regression.** An agronomist crop reply still maps to `spray_field`/`scout_field`/`record_crop_plan`.

---

## ACC-M2 — The projection gate sits below the reply's own verification threshold (Medium)

- **Evidence (source-verified).** `MIN_PROJECTION_QUALITY` is 0.5 (141) and gates the lender key/tax deliverables (662, 720–727, 1727), while the accountant branch recommends `seek_second_opinion` below quality 0.6 (687–692). A reply with quality 0.55 is therefore flagged for verification yet still satisfies the gate and writes tax markers. With a full brief (≥ 80 chars → briefQuality 1) confidence is always 0.76–0.96, so quality is ≥ 0.5 whenever grounding ≥ 0.658 (opening grounding ≥ 0.85), i.e. the published 0.88 accuracy band has no failure mode at the gate.
- **Exact fix.** Use one threshold: set `MIN_PROJECTION_QUALITY = 0.6` and also require `request.suggestion !== 'seek_second_opinion'` for projection keys and tax deliverables, or lower the suggestion threshold to match 0.5. If accuracy is meant to bite, widen the draw band.
- **Positive regression.** A reply with quality 0.55 and `suggestion:'seek_second_opinion'` does not satisfy `resolveProjectionArtifact` and writes no tax deliverables.
- **Negative regression.** A reply with quality 0.7 satisfies both the suggestion and the gate.

---

## ACC-M3 — The reply is first actable one day after its published arrival day (Medium)

- **Evidence (source-verified).** `arrival = addInfoDays(requestDay, 5)` (478–481) and `advanceConsultationNight` resolves only at the Night whose completed clock date is `>= arrival` (607–611, called at `finance-system.ts` 184). A request on day D resolves at Night D+5 and is first readable on morning D+6. `advanceSleepDays` counts mornings (`phase-advance.ts`, 287–372), so sleeping exactly 5 days wakes on D+5 morning with no reply. The request result and alert publish `arrivalDay` (registry 197–203; `consultationAlerts` 1463–1480) without saying this.
- **Exact fix.** Resolve replies at the start of the arrival day (a morning pass or before the interactive phases), or define `arrivalDay = addInfoDays(requestDay, lagDays - 1)` so the published day is the first readable day; additionally publish `firstActableDay` in the request result and the alert.
- **Positive regression.** Request on day 1, sleep 5 days: the reply is present on day 6 morning.
- **Negative regression.** Request on day 1: no reply is present on day 5 morning.

---

## ACC-M4 — Second-opinion recovery is a dead end for the accountant (Medium)

- **Evidence (source-verified).** `resolveSecondOpinion` (1084–1177) records `secondOpinion` but never updates `suggestion` or `deliverable.quality`; `consultEnablingTool` still returns `resolve_second_opinion` for `seek_second_opinion` (1193–1196); a second call is rejected because `secondOpinion` exists (1096–1101). The only consumers of `secondOpinion` are the nutritionist apply path (879) and the crop spray hold (`field-work-resistance.ts`, 241), so for the accountant it changes no gate.
- **Exact fix.** After a resolved accountant second opinion, either upgrade the projection from the reconciled confidence (for example `quality = max(quality, secondOpinion.confidence × grounding)` and re-evaluate the suggestion), or make `consultEnablingTool` return `manage_consultation action=request` once `secondOpinion !== undefined` so the agent is pointed at the only working recovery (rebooking).
- **Positive regression.** A low-quality accountant reply → `resolve_second_opinion` → the enabling tool is a rebook (or the projection quality is ≥ 0.5).
- **Negative regression.** Calling `resolve_second_opinion` again returns `PRECONDITION_FAILED` without changing state.

---

## ACC-M5 — The projection artifact carries no cash-flow figures (Medium)

- **Evidence (source-verified).** `ConsultationDeliverable` (205–211) holds only kind, basis year/day, document key and quality. `buildCashFlowReport(state.ledger)` is used only for grounding and the suggestion (646–654, 687–692); nothing from `CashFlowReport` is persisted on the record. `action:'status'` returns the deliverable (272), and the lender gate consumes only the key (638).
- **Exact fix.** Persist a bounded projection summary on the deliverable (`cashInCents`, `cashOutCents`, `netCents`, `postingCount`, basis date) and surface it in `status` and the ready alert; keep the key as the gate token.
- **Positive regression.** `status` after resolution reports the same `netCents` as `project_cash_flow` at that tick.
- **Negative regression.** A non-accountant reply still carries no projection figures.

---

## ACC-M6 — Request rejections discard the engine's structured reason (Medium)

- **Evidence (source-verified).** `registry/consultation.ts` returns `{state: result.state, code: result.code, data:{specialistId}}` for every request failure (205–209), dropping `field/reason` (386–397), `requestKey` (421–426), the duplicate `id/topic` (442–447) and the `arrivalYearIndex` horizon reason (482–494). `INSUFFICIENT_FUNDS` also carries no enabling tool.
- **Exact fix.** Return `{specialistId, ...(result.data ?? {})}` and add `enablingTool:'borrow_operating_line'` for `INSUFFICIENT_FUNDS` and `enablingTool:'manage_consultation action=status'` for duplicates.
- **Positive regression.** A request on day 362 returns `VALIDATION_ERROR` with `reason:'reply would fall outside the 365-day run horizon'` and `arrivalYearIndex`.
- **Negative regression.** An unknown specialist still returns `UNKNOWN_SPECIALIST` with the supplied id.

---

## ACC-M7 — The un-year-stamped projection marker counts in every later year's lender package (Medium)

- **Evidence (source-verified).** `advanceConsultationNight` appends `lender_doc:cash_flow_projection:<id>` to `applications` (719–748). `lender.ts#lenderFiledDocuments` (592–626) only applies the `yearIndex` filter when the segment after `lender_doc:` starts with digits; this entry's head is `cash_flow_projection`, so it is pushed for any requested year. `file_lender_package` writes year-stamped keys for real filings (672–682), and the doc comment states a prior year's filing cannot satisfy this year's package (588–591). `rolloverOperatingLine` reads the package at day 275 (1269–1274).
- **Exact fix.** Do not append the deliverable key to `applications`; if a marker is needed, write `${LENDER_FILED_DOC_PREFIX}${basisYearIndex}:cash_flow_projection:${id}` through a helper and make `lenderFiledDocuments` ignore un-year-stamped projection entries (or attribute them to the record's basis year).
- **Positive regression.** A year-0 projection leaves `lenderFiledDocuments(apps, 1)` without `cash_flow_projection`.
- **Negative regression.** Filing the artifact in year 0 records a year-stamped key that counts for year 0 only.

---

## ACC-L1 — The `request_consultation` alias schema requires `action`/`verb` (Low)

- **Evidence (source-verified).** `consultationAliasToolEntries` spreads the canonical raw schema (`registry/consultation.ts`, 427–444), whose `allOf[0]` requires `action` or `verb` (87–99). The alias injects `action:'request'` only after validation (436–441), so `request_consultation({specialistId,topic,brief})` is rejected at the boundary. The committed alias test passes `action:'request'` at dispatcher level (`tests/consultation-alias.test.ts`, 57–62) and bypasses validation in the direct-invoke test (72–76).
- **Exact fix.** Give the alias a request-specific schema: no `action`/`verb` property (or `action:{const:'request'}`), with `allOf` requiring `specialistId|specialist_id`, `topic|subject` and `brief|question`.
- **Positive regression.** Dispatcher-level `request_consultation({specialistId:'accountant', topic:'finance', brief})` returns `OK`.
- **Negative regression.** The same call without `topic` returns `VALIDATION_ERROR`.

---

## ACC-L2 — `file_lender_package` required alternatives disagree with its handler (Low)

- **Evidence (source-verified).** `registry.ts#REQUIRED_TOOL_ARGS` requires one of `documents|doc|documentIds` for `file_lender_package` (line 581), but the handler reads only `input['documents']` (`finance-credit.ts`, 615–617). `projectionArtifactId` is read (624–627) yet a call with only that key fails the required clause.
- **Exact fix.** Read `documents ?? doc ?? documentIds` in the handler (normalizing a string or array), and add `projectionArtifactId` as an accepted alternative in the required-args clause.
- **Positive regression.** `file_lender_package({projectionArtifactId:<verified id>})` reaches the handler and records the projection.
- **Negative regression.** A bare `cash_flow_projection` name still returns `MISSING_DOCUMENT`.

---

## ACC-L3 — Consultation ids can be reused after cancel or pruning (Low)

- **Evidence (source-verified).** The id suffix starts at `retained.length` (503–506); cancelling removes a record (1579–1583) and pruning removes resolved records (327–364), so the next booking on the same day can recreate a retired id. Lender artifact ids embed the consultation id (`lender_doc:cash_flow_projection:<id>`), so a persisted artifact id can later resolve to a different consultation.
- **Exact fix.** Persist a monotonic per-day sequence on `ConsultationState` (for example `nextId`) and use it for the suffix, or include the tick/requestKey hash in the id.
- **Positive regression.** Cancel `CONSULT-0-1-1` and rebook on day 1: the new id differs from the cancelled one.
- **Negative regression.** Ids remain unique and the retention cap still holds.

---

## ACC-L4 — Accountant standing-neutrality is undocumented (Low)

- **Evidence (source-verified).** The tool description states the lawyer is no-conflict and standing-neutral (`registry/consultation.ts`, 165) but says nothing for the accountant; `COUNTERPARTY` has no accountant key (`reputation.ts`, 16–40) and no accountant path calls `adjustReputation`.
- **Exact fix.** Add "Accountant is no-conflict and standing-neutral: its advice changes no reputation band" to the description and to `lat.md/information-programs.md#Professional consultations`.
- **Positive regression.** A schema/description test asserts the accountant sentence is present.
- **Negative regression.** No reputation write is added; the counterparty graph is unchanged.

---

## ACC-L5 — Ready-reply alerts carry a past deadline and omit the artifact (Low)

- **Evidence (source-verified).** `consultationAlerts`' shared fields always set `deadlineDay: request.arrivalDay` (1446), including resolved advice (1481–1500), and the advice card omits `deliverable.documentKey` and `taxDeliverables`. `AlertObservation` (observe.ts 2004–2041) does not declare the extra specialist fields the card returns.
- **Exact fix.** Set `deadlineDay` only for pending requests; add `deliverableKey`, `taxDeliverableKeys` and `expiresDay` to the advice card; extend `AlertObservation` with the fields the consultation card actually emits.
- **Positive regression.** A ready accountant card has no past deadline and names the projection artifact id.
- **Negative regression.** A pending card still publishes the arrival deadline.

---

## ACC-L6 — Specialist accuracy/bias is not the shared information-source math (Low)

- **Evidence (source-verified).** `PUBLISHED_ADVICE_SOURCES` (`info-network.ts`, 51–132) lists eight information sources and no specialist. The consultation confidence formula (613–631) is separate from `adviceObservation` (429–468) and `adviceQualityMultiplier` (490–498), so the published specialist accuracy/bias cannot be compared or recomputed from the documented advice maths.
- **Exact fix.** Document the consultation formula in `lat.md/information-programs.md#Professional consultations` and publish `adviceBiasScore(accuracy,bias)` in `status`, or register specialists as advice sources with their own kinds.
- **Positive regression.** `status` reports the accountant bias score (0.86) and the formula is documented.
- **Negative regression.** Existing information-source readouts are unchanged.

---

## ACC-L7 — `taxDeliverables` is not validated by the consultation invariant (Low)

- **Evidence (source-verified).** `assertConsultationState` (1565–1648) validates `deliverable` (kind, lender prefix, quality) but never `taxDeliverables`, so a malformed persisted election/filing key list passes the full invariant hub.
- **Exact fix.** Extend `assertConsultationState`: each tax deliverable must have a known kind, basis day 1–365, quality 0–1, a document key matching its kind prefix (`tax_election:` / `tax_filed:`), and the list must be bounded (≤ 2).
- **Positive regression.** A hand-built record with `taxDeliverables:[{kind:'tax_election', documentKey:'lender_doc:…', …}]` is rejected.
- **Negative regression.** The engine's valid reply passes unchanged.

---

## ACC-L8 — Dead projection helper and stale documentation (Low)

- **Evidence (source-verified).** `verifiedProjectionDocumentKeys` (1690–1708) has no production caller (only tests; grep across `src/` finds the definition alone), while `lat.md/scheduler.md` (line 182) cites it as what "lets the lender gate verify". The live gate calls `resolveProjectionArtifact` instead. `lat.md/finance-night.md` (lines 25–49) also omits the consultation Night pass that the composer runs at `finance-system.ts` line 184.
- **Exact fix.** Either call `verifiedProjectionDocumentKeys` from `file_lender_package` (making it freshness-aware per ACC-H2) or delete it and update `scheduler.md`; add the consultation pass and its ordering to `finance-night.md`.
- **Positive regression.** A docs/source parity check fails if a cited symbol has no live caller.
- **Negative regression.** No engine behavior changes from the documentation edit.
