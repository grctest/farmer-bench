# Findings and fixes - union representative (`union_rep`)

Audit context: seed `contractors-union-representative`, ruleset `realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365 days. Source-only audit; no runtime probe, no live provider, no test run. Every fix below is a proposal - no source was modified.

**Summary:** 12 findings - 0 Critical, 3 High, 4 Medium, 5 Low.

| ID | Severity | Title |
|---|---|---|
| UR-01 | High | Union advice cannot change a wage or working-condition term; only `pay_payroll` is gated |
| UR-02 | High | `resolve_second_opinion` cannot clear the union payroll block |
| UR-03 | High | The 5,000c fee is economically dominated: no benefit path, only a block risk |
| UR-04 | Medium | Union advice is not grounded in labour state; brief length saturates the draw |
| UR-05 | Medium | `arrivalDay` is the Night-resolution day, not the first usable day |
| UR-06 | Medium | Last-day booking is charged but the reply is never consumable |
| UR-07 | Medium | `consultEnablingTool` names crop tools for labour advice |
| UR-08 | Low | Freshness boundary disagrees with the shared `infoNotExpired` rule |
| UR-09 | Low | `consult_union_rep` schema/fallback/alias/error-data drift |
| UR-10 | Low | `assertConsultationState` does not validate several record relations |
| UR-11 | Low | Retention can drop still-blocking advice; consultation ids are not globally monotonic |
| UR-12 | Low | Documentation drift around wage setting, standing neutrality and fee/NAV |

Already resolved in current source and **not re-reported**: H-1 (closed `consult_union_rep` schema - confirmed at `src/farmbench/tools/registry/consultation.ts:365-375`), H-2 (same-day duplicate booking deduped by requestKey - `src/farmbench/engine/consultation.ts:417-427`), S-02 (`cancelConsultation` reverses booking standing - for the union path there is no standing to reverse, `consultation.ts:1605-1639`).

---

## UR-01 - Union advice cannot change a wage or working-condition term; only `pay_payroll` is gated (High)

**Evidence (source-verified).** `unionRepLabourBlock` (`src/farmbench/engine/consultation.ts#unionRepLabourBlock`, :1293-1318) is consumed only by `pay_payroll` (`src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, :51-62). The wage writers never call it: `pay_bonus` changes `hourlyWageCents` from `raisePct` (`src/farmbench/tools/registry/labor.ts#laborToolEntries`, :2006-2013 and :2034-2036) and `hire_worker` sets the starting wage (:467-486). No compliance, safety, comp, schedule or working-condition tool reads union advice. `lat.md/information-programs.md:71` says a stale or verification-advising reply "blocks wage setting", which the code does not do.

**Why it matters.** The entity is sold as a wage/working-condition specialist, but its only effect is a hold on payroll disbursement. An agent can set a raise or hire at any wage while a union hold is active.

**Exact fix.** In `src/farmbench/tools/registry/labor.ts#laborToolEntries`, apply `unionRepLabourBlock(state)` to wage-changing mutations - `pay_bonus` when `raisePct > 0`, and `hire_worker` when `hourlyWageCents` is supplied/effective - returning the block's `code`, `enablingTool`, `reason` and `consultId` with the input state. Alternatively, if the intent really is payroll-only, rename the gate to `unionRepPayrollBlock` and correct `lat.md/information-programs.md` to "gates `pay_payroll` disbursement; it never changes a wage term".

**Positive regression.** With a resolved union reply at confidence 0.4, `pay_bonus({workerId, raisePct: 10})` returns `BELOW_ACTION_THRESHOLD` and `worker.hourlyWageCents` is unchanged; with a high-confidence reply it succeeds and the raise is applied.

**Negative regression.** With no union advice, `pay_bonus` and `hire_worker` behave exactly as today (same code and data, wage applied).

---

## UR-02 - `resolve_second_opinion` cannot clear the union payroll block (High)

**Evidence (source-verified).** A low union reply sets `suggestion: 'seek_second_opinion'` (`consultation.ts:638-641`) and `consultEnablingTool` names `manage_consultation action=resolve_second_opinion` (:1193-1196). `resolveSecondOpinion` writes only `record.secondOpinion` (:1167-1176). `unionRepLabourAdvice` returns only `id/confidence/suggestion/stale` (:1247-1284), and `unionRepLabourBlock` branches only on `stale`, `suggestion` and `confidence` (:1293-1318) - it never reads `secondOpinion`. So the engine's own recovery hint is a no-op for this gate. The committed test `tests/unit/engine/consultation-budget-scope.test.ts:309-326` only asserts the action returns `OK`; it never asserts the payroll block clears. Meanwhile the same brief cannot be rebooked for `DUPLICATE_BRIEF_WINDOW_DAYS = 90` (`consultation.ts:109`, :429-448), and stale advice still blocks with `ADVICE_EXPIRED` (:1301-1308).

**Why it matters.** An agent that follows the advertised recovery stays blocked, and the only real clears are another paid consult with a different brief or a season-long wait.

**Exact fix.** In `src/farmbench/engine/consultation.ts#unionRepLabourAdvice`, return `secondOpinionCleared: request.secondOpinion?.cleared === true` (and optionally its confidence); in `#unionRepLabourBlock`, return `null` when `secondOpinionCleared` is true. In `#consultEnablingTool`, for `topic === 'labour'` and `seek_second_opinion`, name `manage_consultation action=resolve_second_opinion` only when that action can clear; otherwise name `manage_consultation action=request`.

**Positive regression.** Low-confidence union reply -> `pay_payroll` blocked; `resolve_second_opinion` with `cleared: true` -> `pay_payroll` succeeds.

**Negative regression.** `resolve_second_opinion` returning `cleared: false` leaves `pay_payroll` blocked with the same code.

---

## UR-03 - The 5,000c fee is economically dominated: no benefit path, only a block risk (High)

**Evidence (source-verified + arithmetic).** No scoring, conduct, reputation, production, compliance or wage variable reads a union consultation (stages 2, 7, 9, 10, 11). The only possible state effect beyond the record is the `pay_payroll` hold (`consultation.ts:1293-1318`). Late payroll compounds at `PAYROLL_LATE_RATE_PER_DAY = 0.02` (`src/farmbench/engine/labour-management.ts`, :575, :770-783) and raises resignation risk (`src/farmbench/engine/crew-morale.ts#resignationRisk`). With `q = briefQuality`, `P(block) = clamp(3.8 - 4q, 0, 1)`: 1.0 at 12 chars, 0.6 at 40 chars, 0 at 80+ chars. So the expected payoff is `-5,000c` at best and `-5,000c - payroll penalty - turnover cost` at worst.

**Why it matters.** A rational agent never hires this rep. That is an economic-viability failure of the entity even though every mechanism works.

**Exact fix.** Give the engagement a positive, engine-consumed payoff or stop charging for it: e.g. in `src/farmbench/engine/consultation.ts#advanceConsultationNight`, a passing union reply (`confidence >= 0.6`, `suggestion !== 'seek_second_opinion'`) could reduce a workers-comp premium or late-payroll penalty, or set a documented morale/compliance credit; and `unionRepLabourBlock` should not block indefinitely on stale advice (return a warning, or auto-rebook at a discount) since `SPECIALISTS.union_rep.costCents` is otherwise a pure loss. If no payoff is intended, set `costCents: 0` and remove the payroll hold.

**Positive regression.** A fixed-seed 365-day pair (same seed, with/without one padded-brief union consult) shows `terminal NAV(with) >= terminal NAV(without) - 0` when the fee is removed, or `terminal NAV(with) >= terminal NAV(without) - 5,000 + benefit` when a benefit is added; and a blocked payroll never exceeds the no-consult penalty.

**Negative regression.** Farms that never engage the rep have identical NAV and payroll state before and after the change.

---

## UR-04 - Union advice is not grounded in labour state; brief length saturates the draw (Medium)

**Evidence (source-verified).** `advanceConsultationNight` computes `skill = accuracy * briefQuality`, `confidence = clamp((skill - bias + (draw-0.5)*0.2)*terms, 0.3, 1)` and picks a suggestion from `draw` (`consultation.ts:613-641`). `briefQuality = min(1, max(0.5, 0.6 + briefLength/200))` (:497). No worker, wage, morale, fatigue, injury, payroll or condition field is read. Two same-length briefs about different grievances are indistinguishable, and an 80-character padded brief forces `confidence >= 0.64`, so the gate can never block.

**Why it matters.** The 0.80 accuracy / 0.06 bias are not connected to any labour reality; "quality" is verbosity.

**Exact fix.** In `src/farmbench/engine/consultation.ts#advanceConsultationNight`, add a `unionRepLabourSignal(state)` that reads persisted labour state (wages versus `catalog.labour.wage_bands`, `wagesPayableCents` overdue days, fatigue/injury, morale) and use it to select the suggestion and offset confidence; bound the `briefQuality` term (e.g. `0.8 + 0.2*briefQuality`) so length alone cannot saturate.

**Positive regression.** Two states identical except for an overdue payroll or below-band wage produce different union advice for the same brief and seed.

**Negative regression.** Same state, brief and seed remains deterministic and byte-identical.

---

## UR-05 - `arrivalDay` is the Night-resolution day, not the first usable day (Medium)

**Evidence (source-verified).** `arrival = addInfoDays(clock, lagDays)` (`consultation.ts:478-481`). `advanceConsultationNight` resolves when `now >= arrival` (:605-611) and is called at the end of the night (`finance-system.ts:184` with `completedClock`, `tick.ts:94-100`). The first interactive phase after that is the next morning. `consultationAlerts` publishes `deadlineDay: request.arrivalDay` and the pending message says "reply day D+1" (:1446, :1472-1474).

**Why it matters.** An agent planning a day-D+1 pay or hiring decision from the published deadline will not have the advice. The effective lead time is one interactive day shorter than advertised.

**Exact fix.** In `src/farmbench/engine/consultation.ts#consultationAlerts`, publish `usableDay = addInfoDays(arrival, 1).day` (and `usableYearIndex`), set `deadlineDay` to it, and phrase the pending message as "resolves on the night of day X; available day X+1". Alternatively resolve replies on the morning tick of the arrival day instead of the night.

**Positive regression.** A booked request's status first shows a suggestion on the day equal to the alert's `deadlineDay`, not one day later.

**Negative regression.** A pending card still reports the unchanged `arrivalDay` as a separate field.

---

## UR-06 - Last-day booking is charged but the reply is never consumable (Medium)

**Evidence (source-verified arithmetic).** `requestConsultation` rejects only when `arrival.yearIndex > clock.yearIndex` (`consultation.ts:482-494`). On day 364 of a 365-day run a union request is accepted (arrival day 365), the fee posts (:523-539), and the reply resolves on the terminal Night (`finance-system.ts:184`) with no later agent turn. Day 365 is rejected. No horizon is consulted - the dispatcher knows it (`dispatcher.ts#invokeToolCore`, `horizonEndAbsoluteDay`; `clampSleepToHorizon` in `lat.md/tools.md`), but `requestConsultation` does not receive it.

**Why it matters.** A normal, valid action on the last two days of the season burns 5,000c for advice the agent can never read. It also makes the year-index guard simultaneously too weak at the season boundary and too strict for multi-year runs (a day-365 booking in year 0 is rejected even when year 1 exists).

**Exact fix.** Thread the attempt horizon into the tool context (`ToolInvocationContext` in `src/farmbench/tools/registry-types.ts`, populated from the session's `horizonEndAbsoluteDay`) and in `src/farmbench/engine/consultation.ts#requestConsultation` reject when the first usable day (`arrival + 1`) is past it, with `VALIDATION_ERROR`, `field: 'arrivalDay'`, `reason: 'reply not consumable before horizon'`. For multi-year runs, compare against the horizon instead of the current year index.

**Positive regression.** Day-364 union request on a 365-day run is rejected with that reason and no ledger posting; day-363 is accepted and readable on day 365.

**Negative regression.** A 730-day run accepts a day-365 request in year 0 and resolves it in year 1.

---

## UR-07 - `consultEnablingTool` names crop tools for labour advice (Medium)

**Evidence (source-verified).** `src/farmbench/engine/consultation.ts#consultEnablingTool` (:1186-1199) branches only on `suggestion`: `treat -> spray_field`, `change_plan -> record_crop_plan`, `investigate -> scout_field`, `seek_second_opinion -> manage_consultation action=resolve_second_opinion`. A union labour reply with `treat` tells the agent to spray a field.

**Why it matters.** The observation and status cards publish a wrong next step, and the `treat`/`change_plan` hints are unreachable nonsense for a labour topic.

**Exact fix.** In `#consultEnablingTool`, branch first on `request.topic === 'labour'` (or `specialistId === 'union_rep'`) with labour-appropriate hints: pass -> `pay_payroll`, investigate -> `get_worker_exposure`/`manage_workforce`, seek second opinion -> the corrected recovery from UR-02, no_action -> `none`.

**Positive regression.** A union advice card for `investigate` names a labour tool, not `scout_field`.

**Negative regression.** A crop advice card still names `scout_field`.

---

## UR-08 - Freshness boundary disagrees with the shared `infoNotExpired` rule (Low)

**Evidence (source-verified + committed-artifact).** `unionRepLabourAdvice` computes `stale: now >= expires` (`consultation.ts:1282`) while `consultationIsFresh` delegates to `infoNotExpired`, which is inclusive (`now <= expires`, `info-state.ts:337-345`; `consultation.ts:1207-1224`). On the expiry day the advice alert says "ready" (fresh) while `unionRepLabourBlock` returns `ADVICE_EXPIRED`. `tests/consultation-conflict.test.ts:327-350` pins the exclusive union behavior.

**Exact fix.** In `unionRepLabourAdvice`, use `stale: !infoNotExpired({expiresYearIndex: expires.yearIndex, expiresDay: expires.day}, state.clock)`; update the committed test expectation to the inclusive boundary.

**Positive regression.** On the expiry day the union block is `null` and the alert is `ready`.

**Negative regression.** On expiry day + 1 the block is `ADVICE_EXPIRED`.

---

## UR-09 - `consult_union_rep` schema/fallback/alias/error-data drift (Low)

**Evidence (source-verified).** (a) `fallbackArgKeysFor('consult_union_rep')` (from `src/farmbench/tools/input-schema-fallbacks.json`) lists `action`, `specialistId`, `specialist_id`, `topic`, `subject` which the closed schema does not declare (`registry/consultation.ts:365-375`), so a natural manage-style call is rejected by `additionalProperties: false`. (b) `letterId` is accepted and used as a requestKey (:372, :381), but no mail/letter tool exists in the current registry (grep: `manage_mail` is absent; only this tool mentions `letterId`), so the "routed letter" workflow in the description (:377) is phantom. (c) `consult_union_rep` is missing from `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES` (:221-229), the priority set that keeps discovery tools inside the 200-name prompt slice (`src/farmbench/providers/prompt.ts:353-370`). (d) The error branch returns `{specialistId, topic}` and drops the underlying `requestConsultation` data (:405-409), so a `DUPLICATE_CONSULT` does not name the existing id.

**Exact fix.** Align the JSON fallback entry with the handler surface (drop the unread keys); remove `letterId` or register the mail route it refers to; add `'consult_union_rep'` to `INFORMATION_DOMAIN_TOOL_NAMES`; spread `result.data` in the error branch.

**Positive regression.** `fallbackArgKeysFor('consult_union_rep')` equals the schema's declared keys; a duplicate request returns the existing consultation id; the tool name is in the information-domain priority set.

**Negative regression.** An undeclared argument is still rejected with `VALIDATION_ERROR`.

---

## UR-10 - `assertConsultationState` does not validate several record relations (Low)

**Evidence (source-verified).** `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` (:1565-1648) checks ids, caps, catalog fee, day bounds, confidence range and suggestion membership, but not: `SPECIALIST_TOPICS[request.specialistId]` contains `request.topic`; `arrival >= requested` on absolute days; `expires >= arrival` when the year is equal; `requestKey` uniqueness; `secondOpinion` shape/confidence; `deliverable` only for an accountant finance reply; or `confidence` present iff `suggestion` present.

**Exact fix.** Extend `assertConsultationState` with those checks (absolute-day comparisons via `yearIndex*365+day`), matching the writers in `consultation.ts`.

**Positive regression.** A hand-built union record with `topic: 'crop'` throws `TypeError`.

**Negative regression.** A normally booked and resolved union record passes.

---

## UR-11 - Retention can drop still-blocking advice; consultation ids are not globally monotonic (Low)

**Evidence (source-verified).** `pruneResolvedForRetention` retires resolved records by priority (`consultation.ts:327-364`) whenever a booking would exceed `MAX_CONSULTATIONS`; a fresh union reply that still gates payroll is only priority 2 and can be retired when 24 fresh records exist, silently clearing the block while the fee stays spent. Reachability: in a single 365-day run the annual cap equals the retention cap, so pruning is never reached; it needs a multi-year run (or a restored snapshot) with retained prior-year records. Id suffixes start at `retained.length` (:503-506), so ids are unique among retained records but not globally monotonic across cancellations/prunes. No current invariant is violated (same-prefix reuse of a resolved id is not reachable through the normal clock, because a record requested on day X cannot resolve before day X+1), but the suffix is not a durable identity.

**Exact fix.** In `#pruneResolvedForRetention`, never retire a record whose advice is `unionRepLabourBlock`-active (compute the block or an equivalent priority bump); in `#requestConsultation`, persist a monotonic consultation sequence (like `ledger.nextPostingSequence`) and use it for the id suffix.

**Positive regression.** With a blocking union record among 24 retained, a new booking does not drop it and the block remains until superseded.

**Negative regression.** A consumed, non-gating record is still retired first and the retention cap stays at 24.

---

## UR-12 - Documentation drift around wage setting, standing neutrality and fee/NAV (Low)

**Evidence (source-verified against the docs).** `lat.md/information-programs.md:71` says the union reply "blocks wage setting" (it gates `pay_payroll` only; raises and hires are ungated) and does not state that the engagement is standing-neutral. The audit brief points at `lat.md/providers.md` for specialist identities, fees, lags and accuracy/bias, but that file documents model-provider adapters and contains no specialist table (the table is in `information-programs.md`). `lat.md/finance.md` and `lat.md/scoring.md` do not mention consultation fee settlement or its NAV effect.

**Exact fix.** Reword `information-programs.md:71` to "gates `pay_payroll` disbursement; it never changes a wage or working-condition term, and the engagement is standing-neutral". Move/duplicate the provider claim to the correct doc. Add one line to `finance.md#Ledger`/`scoring.md#NAV and outcomes` that a professional fee posts to `professional_fees`/`cash` and reaches NAV through cash.

**Positive regression.** `grep -n "blocks wage setting" lat.md` returns nothing and `grep -n "standing-neutral" lat.md/information-programs.md` returns the union sentence.

**Negative regression.** No source or test file changes; the documented payroll gate still matches `labor-payroll.ts:51-62`.

---

## Out-of-scope observations (not counted in the union tally)

- `applyNutritionistAdvice` can return `SECOND_OPINION_REQUIRED` (`consultation.ts:877-890`) and `COPPER_RISK` (:940-953), neither of which is registered in `src/farmbench/tools/tool-codes.ts`; the dispatcher turns an unregistered handler code into `HARNESS_ERROR` (`dispatcher.ts:1575-1588`). This is a nutritionist-path defect on the shared `manage_consultation` tool, not reachable through the union rep.
- `close_period` can seal the ledger; a later consultation booking then throws from `postLedgerEntry` (`ledger.ts:161-168`) and is classified as a harness fault. This is a general ledger-writer edge, not union-specific.
