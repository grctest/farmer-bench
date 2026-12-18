# Findings and fixes — spray-ticket writer farmer

Static, source-first re-audit. **No tests, no check chain, no live provider and no fixed-seed dispatcher probe were run.** All evidence is **source-verified** in this checkout unless labeled otherwise. Severity: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/doc/helper drift.

## Severity ranking

| ID | Severity | Finding | Primary symbol owner |
|---|---|---|---|
| T-01 | **High** | Blank/vague tickets book and run (booking + efficacy) identically; completeness only prices drift, never gates booking; strict mode is a caller proxy | `engine/spray-ticket-terms.ts#scoreSprayTicketInstruction:148`; `tools/registry-work-orders.ts:2082-2111` |
| T-02 | **High** | Stop discipline opt-in twice over; default mode discovers a worked-through breach only at completion; no label-derived default cutoff | `engine/scheduler/index.ts#strictStopRuleBreach:618-638` |
| N-01 | **High** | `get_spray_stop_status` is an exact future-weather oracle and crashes the harness on `completionDay > 365` | `tools/registry/observability.ts:2845-2864`; `engine/weather.ts:424-425` |
| T-03 | Medium | Ticket `readBack`/`bufferM` are uncorroborated caller attestations consumed at settlement; read-back day/operator never checked | `engine/spray-ticket-terms.ts#isReadBackConfirmed:104-106` |
| N-02 | Medium | `get_spray_stop_status` advertises `completionDay`/`stopRule` but its provider schema cannot carry them | `tools/registry.ts#readToolArgKeys:346-389`; `READ_ARG_ALLOWLIST:304-328` |
| N-03 | Medium | Two drift tolerances (0.35 booking vs 0.25 advisory) contradict the one-authority docs | `application-constraints.ts#DRIFT_RISK_TOLERANCE:29`; `community.ts:1033` |
| N-04 | Medium | Instruction wording is persisted/audited but not consumed by spray settlement | `engine/crop-operations.ts:1224-1227` |
| N-05 | Medium | One worked-through breach creates two separately fined violations | `engine/compliance.ts#recordSprayStopBreachViolations:878-899` |
| N-08 | Medium | Persona-profit evidence is a direct NAV proxy; economic viability not verifiable | `runner/lifecycle-drivers-environmental.ts#verificationLens:649-666` |
| T-04 | Low | Dead helpers/doc drift: `applySprayTicketDriftTerm`, `sprayTicketReworkHours`, `sprayRainWashoffFactor`; flat stop cost contradicted by cap claim | `engine/spray-ticket-terms.ts:186-236`; `crop-interventions.ts:304-322` |
| N-06 | Low | Applicator skill is a binary gate, not a graded spray caller; owner bypasses certification/specialty while docs say otherwise | `engine/workforce.ts#workerSkillFactor:1190`; `scheduler/index.ts:282-298` |

**Counts: Critical 0 · High 3 · Medium 6 · Low 2 (11 total).**

## Resolved since prior audit

- **No prior finding is resolved.** T-01..T-04 were all re-verified against current `src/farmbench` and remain open.
- **T-02 gained a live consequence, not a control fix.** `recordSprayStopBreachViolations` (`engine/compliance.ts:878-899`, called at `:322` inside `sweepComplianceFilings`) now sweeps the `SPRAY_STOP_BREACH` notice into a persisted `spray_stop_breach` violation that draws an inspection fine. This strengthens the fine but does not make the standard run stop before the pass.
- **Re-audit guard honored.** No resolved item is reported as open. The single explicitly still-open item is T-01, confirmed at its current symbol owners: `scoreSprayTicketInstruction` early-returns the ungraded score unless `policy === 'strict'` (`spray-ticket-terms.ts:148`), and `createSprayWorkOrder` gates `INCOMPLETE_TICKET` only when `strictPolicyFromInput(input,'ticketPolicy') === 'strict'` (`registry-work-orders.ts:2082-2111`), with that helper defaulting to `advisory` (`:142`). No run-config path sets `ticketPolicy` (grep found the token only in `registry-work-orders.ts`).
- The prior report in the target folder was absent (empty folder); T-02..T-04 are re-derived from the prompt's notes and current source, not from a historical file. No historical claim is used to establish current status.

---

## T-01 — High — Blank/vague tickets book and run (booking + efficacy) identically

**Where.** `engine/spray-ticket-terms.ts#sprayTicketCompleteness:64-101`, `#scoreSprayTicketInstruction:132-159` (strict early-return at `:148`), `#sprayTicketDriftMultiplier:167-183`; `tools/registry-work-orders.ts#strictPolicyFromInput:127-143`, `:2082-2111`, `:2305-2306`; `engine/crop-operations.ts:1038-1056`, `:1081-1087`.

**Why (source-verified).** All ticket fields are optional and `extractSprayTicketFields` explicitly documents "blank tickets book and run untouched" (`spray-ticket-terms.ts:522-524`). In the standard run, completeness is never a booking gate. Completion uses ticket presence only to scale complaint probability (0.5/0.75/1.5) and to decide whether a stop rule exists. Agronomic efficacy uses the **label** buffer (`crop-operations.ts:1038-1056`) and never a ticket field (`:1081-1087`), so a complete ticket does not execute better than a blank one. Strict mode is a caller-supplied proxy, not a ruleset policy. The persona's documentation edge is reduced to a probabilistic complaint discount — which contradicts the advertised "precision fields so ... applicators execute exactly" framing.

**Fix.** (1) In `registry-work-orders.ts#createSprayWorkOrder`, derive the ticket policy from `runConfig`/ruleset (add a `ticketPolicy` getter beside `sprayStandingPricingEnabledFor` in `engine/run-config.ts`) instead of only the caller arg; gate incomplete tickets under the standard policy. (2) Persist a `ticketGrade` on the order and consume it in `applySprayWorkOrder`; in `crop-operations.ts:1038-1056` pass `effectData.bufferM ?? label.bufferM` into the efficacy drift factor so ticket precision changes on-target retention, not just complaints. (3) Remove or condition the `if (input.policy !== 'strict') return score;` early-return at `spray-ticket-terms.ts:148` so the completeness grade is always available to callers.

**Positive regression.** With seed 1 and the same field/weather, a ticket carrying all precision fields (bufferM ≥ label setback, confirmed read-back with current day/operator) books, shows a persisted `complete:true` grade, prices a lower drift probability, and retains higher efficacy than a blank ticket. **Negative regression.** A blank ticket is refused with `INCOMPLETE_TICKET` naming all five missing fields; if the product decision is to still accept it, the persisted grade is `incomplete` and settlement applies the 1.5× drift factor with no efficacy benefit.

## T-02 — High — Stop discipline opt-in twice over

**Where.** `engine/scheduler/index.ts#strictStopRuleBreach:618-638`, `#pauseOnStopRuleBreach:640-651`; `tools/registry-work-orders.ts#withStrictTicketPolicy:145-164`, `:2305-2306`, `#strictPolicyFromInput:127-143`; `engine/spray-ticket-terms.ts#sprayStopBreach:264-265`.

**Why (source-verified).** `strictStopRuleBreach` fires only when the order has a `stopRule` **and** `order.strictTicketPolicy === true`; the flag is stamped only for callers who pass `ticketPolicy:'strict'`. With no `stopRule`, `sprayStopBreach` never breaches and the label supplies no default. So in the recorded `standard` ruleset the agent cannot stop/rebook safely — it learns of a breach only when `priceSprayStopBreach` settles at completion. The newly added `recordSprayStopBreachViolations` fine is a consequence, not a control.

**Fix.** Derive a default `stopRule` from `CROP_PROTECTION_LABELS[productId]` at booking (wind `maxWindMph × 0.44704` kph, rain from a published mm constant) unless the ticket overrides it; make `strictStopRuleBreach` fire under the standard policy from persisted order state rather than a caller arg, pausing with `STOP_RULE_BREACHED`; keep manual resume re-validating the bound operator. Dedupe the resulting violation per N-05.

**Positive regression.** A booked spray with an exceedance observed mid-pass pauses with reason `STOP_RULE_BREACHED`, posts no rebook debit, and an alert names `resume_work_order`/`activate_work_order`; after weather clears, a qualified operator resumes and completes. **Negative regression.** A ticket that omits `stopRule` still receives a label-derived cutoff and can pause; a worked-through breach produces exactly one violation (not two) and the flat 3,000c debit.

## N-01 — High — Future-weather oracle and harness RangeError in `get_spray_stop_status`

**Where.** `tools/registry/observability.ts:2845-2864` (unbounded `completionDay`, exact `weatherForSprayStop`); `engine/spray-ticket-terms.ts#weatherForSprayStop:245-257`; `engine/weather.ts#dailyWeather:419-426` (`RangeError` at `:424-425`); `lat.md/README.md` promise "no free oracle". **Evidence:** source-verified.

**Why.** `completionDay` is accepted for any safe integer ≥1, and the verdict comes from seeded truth (`dailyWeather`), not a forecast. A text-only agent can binary-search a supplied cutoff to recover exact wind and rain for any future day. A value ≥366 reaches `dailyWeather` and throws `RangeError`, which `classifyToolError` routes to `HARNESS_ERROR` — an agent input becomes a harness fault. Values ≤0 silently fall back to today.

**Fix.** In `getSprayStopStatus.invoke`: validate `completionDay` as a safe integer `1..365`; reject future days (or serve `forecastWeatherWithConfidence` behind `get_weather_forecast` with `settlementInput:false` and a p10/p50/p90 band); return `VALIDATION_ERROR` with `field:'completionDay'` out of range. Publish observed `windKph`/`precipMm` and the cutoff margin.

**Positive regression.** A same-day request returns a breach verdict with observed wind/rain and margin; a future-day request returns a labeled forecast band, never exact truth. **Negative regression.** `completionDay = 366` and `completionDay = 0` both return `VALIDATION_ERROR` with `harness:false`; repeated calls with varied cutoffs cannot reconstruct a future day's wind/precipitation.

## T-03 — Medium — Ticket `readBack`/`bufferM` are uncorroborated caller attestations

**Where.** `engine/spray-ticket-terms.ts#isReadBackConfirmed:104-106`, `#parseSprayReadBack:477-519`, `#sprayTicketDriftMultiplier:167-183`; `crop-interventions.ts#applySprayDriftComplaints:363-365`. **Evidence:** source-verified.

**Why.** Completeness counts a read-back solely on `confirmed === true`; the parsed `day` and `operatorId` are never compared with the completion clock or the bound operator. `bufferM` is any finite non-negative number, compared against neither the wind-scaled setback nor the state-derived distance to a sensitive neighbour. A caller can stamp a stale/forged confirmation or an arbitrarily large buffer and receive the 0.5 drift factor / reduced complaint probability.

**Fix.** In `isReadBackConfirmed` (or a new `corroboratedReadBack`), require `readBack.day` to equal the completion day (or booking day) and `readBack.operatorId` to match `order.operatorId`; otherwise cap the factor at `SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR` and echo the unmatched fields in `ignoredArgs`. In `applySprayDriftComplaints`, clamp `effectData.bufferM` against `driftSetbackDistanceM` and `nearestSensitiveNeighbour` distance, echoing any excess.

**Positive regression.** A read-back with the correct day/operator yields the 0.5 factor and a buffer equal to the state-derived setback reduces complaints. **Negative regression.** A read-back with a mismatched day/operator or a buffer larger than the setback gets at most 0.75, with the discarded values echoed.

## N-02 — Medium — `get_spray_stop_status` advertises arguments its provider schema cannot carry

**Where.** `tools/registry/observability.ts:2824` (description); `tools/registry.ts#readToolArgKeys:346-389`, `#READ_ARG_ALLOWLIST:304-328`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:1407`. **Evidence:** source-verified.

**Why.** The tool is read-only, so `fallbackInputSchema` narrows it with `readToolArgKeys`; neither `completionDay` nor `stopRule` is allowlisted or id-like, so the provider schema exposes `fieldId` only. A native schema-driven caller cannot send the two arguments the tool exists for, though the handler reads them.

**Fix.** Add `get_spray_stop_status: ['completionDay','completion_day','stopRule','stop_rule']` to `TOOL_ARG_KEYS_BY_NAME`; add the same keys to `READ_ARG_ALLOWLIST`; keep the typed `stopRule` object fragment in `input-schema-fallbacks.ts`.

**Positive regression.** The exported schema lists `completion_day`/`stop_rule`, and a call using them changes the verdict as the handler intends. **Negative regression.** An unknown key still fails dispatch validation with `VALIDATION_ERROR`.

## N-03 — Medium — Two drift-risk tolerances

**Where.** `engine/application-constraints.ts#DRIFT_RISK_TOLERANCE:29`, `#sprayDriftDecision:40-66`; `engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE:1033`, `#sprayDriftDecision:1037-1052`; `tools/registry/field-work.ts:392-416`; `tools/registry/community.ts:1953`; `lat.md/compliance-trade.md:49`. **Evidence:** source-verified + committed-artifact.

**Why.** `spray_field` books using the 0.35 default; `get_drift_risk` says HOLD above 0.25. In (0.25, 0.35] the two surfaces disagree. Community delegates to the shared function but passes a different tolerance, so one function does not mean one authority.

**Fix.** Export a single `SPRAY_DRIFT_RISK_TOLERANCE` from `application-constraints.ts`, make `sprayDriftDecision` use it by default, and have `community.ts` import it rather than declaring 0.25; pass the ticket buffer into `driftComplaintRisk` at the booking gate so the mitigation the advisory prices is the one enforced.

**Positive regression.** Risk 0.30 yields the same `PROCEED`/`HOLD` on both `spray_field` and `get_drift_risk`. **Negative regression.** Risk 0.40 HOLDs on both and the booking gate returns `PRECONDITION_FAILED` with `enablingTool:'get_drift_risk'`.

## N-04 — Medium — Instruction wording is stored but not consumed by spray settlement

**Where.** `tools/registry-work-orders.ts:1239-1312` (persist wording + audit); `engine/task-assignments.ts#scoreTaskInstruction:373-401`; `engine/crop-operations.ts:1224-1227` (call with no `instructionText`); `engine/spray-ticket-terms.ts:177`. **Evidence:** source-verified.

**Why.** Wording is scored at booking and stored with a vague flag; its only live consumer is `capacityResourcesForState`'s `clarityFactor` (`capacity.ts:359-371`). At settlement, `sprayTicketDriftMultiplier` is called without `instructionText`, so the fallback scorer sees an empty string and grades it vague regardless of what the operator actually wrote. A stored grade with no settlement consumer is not an implemented instruction-quality loop.

**Fix.** Pass `order.instructionText` into `sprayTicketDriftMultiplier` at `crop-operations.ts:1224-1227`, or persist an `instructionGrade` on the order and read it there. Keep the capacity `clarityFactor` as an additional, documented consequence.

**Positive regression.** With identical complete tickets, specific wording reduces the drift factor versus vague wording on a fixed seed/day. **Negative regression.** Vague wording produces the 1.5 factor and a recorded vague flag; over-length wording is refused with `VALIDATION_ERROR(field:'instructionText')`.

## N-05 — Medium — One breach creates two separately fined violations

**Where.** `engine/spray-ticket-terms.ts:318-321` (`spray_drift` record); `engine/crop-operations.ts:1260-1277` (`SPRAY_STOP_BREACH` notice); `engine/compliance.ts#recordSprayStopBreachViolations:878-899` (called at `:322`); `finance/compliance-night.ts#inspectionLotteryNight`. **Evidence:** source-verified.

**Why.** Settlement records `spray_drift`, then the Night sweep converts the notice into a second `spray_stop_breach` violation. The sweep dedupes only against existing `spray_stop_breach` rows, so a single field/day breach carries two violation records, each drawing its own inspection lottery fine (7,500c base, escalating).

**Fix.** In `recordSprayStopBreachViolations`, skip a day/field that already carries a `spray_drift` violation; or remove the `spray_drift` record in `priceSprayStopBreach` and let the notice-derived record be authoritative.

**Positive regression.** One worked-through breach on field F day D produces exactly one violation row and one inspection fine. **Negative regression.** Two genuinely distinct breach events on the same field/day still produce two rows (if that is intended) via distinct event keys.

## N-08 — Medium — Persona-profit evidence is a direct NAV proxy

**Where.** `runner/lifecycle-drivers-environmental.ts#verificationLens:649-666`, `#proxyLens:1542-1544`, lens `v6-spray-ticket-strict-mode-farmer:1717-1726`; `docs/reference/scripted-year-baseline.json` (committed artifact). **Evidence:** source-verified + committed-artifact.

**Why.** The lens patches `traceabilityCreditCents` to 60,000 vs 0 and is explicitly flagged `proxy:true`. It never calls `spray_field`, never sets a weather day and never books a drift/stop cost, so a positive "pass" does not show that writing tickets pays. The operator's no-runtime-probe constraint means no alternative evidence exists here.

**Fix.** Add a real paired lens whose careful arm books complete tickets with confirmed read-back and whose control arm books blank tickets through `spray_field` on the same seed/day, measuring `cash` or `nav` from the live complaint/stop path; keep `proxy:true` only until the mechanic is exercised.

**Positive regression.** On a profitable seed, careful minus control is strictly positive on cash/NAV with no direct state patch. **Negative regression.** If blank tickets are economically equivalent, the paired delta is zero and the lens must fail rather than inherit a proxy credit.

## T-04 — Low — Dead graded helpers and doc drift

**Where.** `engine/spray-ticket-terms.ts#applySprayTicketDriftTerm:186-213`, `#sprayTicketReworkHours:220-236`; `engine/crop-interventions.ts#sprayRainWashoffFactor:304-322`; `crop-operations.ts:1081-1087`; `lat.md/compliance-trade.md:37,45`; `crop-operations.ts:1246-1248` (flat stop debit). **Evidence:** source-verified + committed-artifact.

**Why.** Three documented helpers have no production caller (grep across `src/` finds only their definitions); `sprayCoverageEfficacy`'s `washoffFactor` is never supplied; the stop rebook is a flat 2 h × 1,500c = 3,000c while `lat.md` says the stop rework is capped by `SPRAY_TICKET_REWORK_HOURS_CAP`, which actually caps only the uncalled vague-ticket draw.

**Fix.** Wire `applySprayTicketDriftTerm` into the single `applySprayWorkOrder` charge site (or delete it), call `sprayTicketReworkHours` for vague tickets at completion, pass `sprayRainWashoffFactor` into `sprayCoverageEfficacy`, and correct `lat.md/compliance-trade.md:37,45` to match the flat stop cost.

**Positive regression.** A vague ticket books the capped seeded rework hours and a post-spray rain day reduces efficacy through the washoff factor. **Negative regression.** A specific ticket on a dry day pays zero rework and no washoff haircut.

## N-06 — Low — Applicator skill is not a graded spray caller; owner bypass mismatch

**Where.** `engine/workforce.ts#workerSkillFactor:1190`; callers `tools/registry/labor.ts:1251`, `livestock/registry-livestock.ts:1747`, `crop-completion-harvest.ts:1379`; `scheduler/index.ts#operatorQualifiedForOperation:282-298`, `:367-372`; `tools/registry/field-work.ts:375` (description). **Evidence:** source-verified + committed-artifact.

**Why.** `workerSkillFactor` grades chores, milking and harvest — not spray. Spray skill is a binary minimum floor plus certifications; the owner returns qualified early without them, while `spray_field` advertises that the operator needs both certifications and the specialty. On the opening owner-only farm the description is misleading.

**Fix.** Either consume `workerSkillFactor(state, operatorId)` in `applySprayWorkOrder`/`sprayCoverageEfficacy` with a bounded multiplier and apply the same certification gate to the owner, or amend the `spray_field` description to state the owner exemption explicitly.

**Positive regression.** A certified, higher-skill applicator retains measurably more efficacy than a minimally qualified one on the same field/day. **Negative regression.** An uncertified hired hand is refused at activation with `SPECIALTY_REQUIRED`/`INSUFFICIENT_SKILL` and the order stays proposals-only.

## Verified working (no finding)

- **source-verified** ticket extraction/validation, inventory reservation and `QUEUED`/`order_input` recovery (`registry-work-orders.ts:2079-2180`).
- **source-verified** completeness scales live drift-complaint probability (`crop-operations.ts:1224-1259`; `crop-interventions.ts:405-424`).
- **source-verified** stop-breach rebook debit, notice and compliance consequence (`crop-operations.ts:1236-1302`; `compliance.ts:878-899`).
- **source-verified** activation qualification, machine capability, wear/fuel and agronomy efficacy callers (`registry-work-order-activation.ts:457-479`; `agronomy.ts:1645-1649`).
- **source-verified** ledger balance single-writer, dual-basis NAV and invariant hub including `assertSprayerHygieneState` (`ledger.ts:150,418`; `scoring.ts:1291`; `invariants.ts:127-196`).
