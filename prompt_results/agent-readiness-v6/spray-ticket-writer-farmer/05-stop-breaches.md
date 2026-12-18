# Stage 5 — Stop breaches

**Stage verdict: Partial.** A worked-through stop breach is genuinely priced: it records a violation, routes drift complaints, posts a flat rebook debit and emits a `SPRAY_STOP_BREACH` notice that feeds a persisted `spray_stop_breach` violation. The control side is weak: the automatic pause exists only when the caller set `strictTicketPolicy`, the ticket `stopRule` itself is optional, and the stop weather is a whole-day value rather than a per-pass observation. The agent generally discovers a breach at completion, not while it can still stop. One breach currently creates **two** separately fined violations (N-05).

**Audit frame:** seed 1 (recorded, not executed); `standard` ruleset; default owner-only opening; 365-day / 1,460-tick horizon, 4 phases/day. **Runtime behavior not re-probed.**

## Evidence matrix

| Concern | Public tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Stop rule on ticket | `spray_field` `stopRule`/`stop_rule` {windKphMax, rainRisk} | field-work entry, phase M/A/E | `parseSprayStopRule` finite, ≥0; absent allowed | stored in effectData | scheduler `strictStopRuleBreach` at dispatch/ticks | order effectData | none | none unless breached | `spray-ticket-terms.ts#parseSprayStopRule:435-475`; `work-orders.ts:259` | source-verified |
| Pre-booking comparison | `get_spray_stop_status` | observability, phase `'*'`, readOnly | `sprayStopBreach` vs `weatherForSprayStop` | none | none | reads clock/field | `breach`, `reasons`, `enablingTool` | none | `observability.ts:2815-2898` | source-verified |
| Automatic pause (control) | `strictTicketPolicy` caller arg; no public opt-in from ruleset | `withStrictTicketPolicy` stamps only when `ticketPolicy==='strict'` | `strictStopRuleBreach` requires `order.strictTicketPolicy === true` and a rule | `pauseWorkOrder(order,'weather','STOP_RULE_BREACHED',...)` | scheduler tick / activation | paused order + resume conditions | `paused_operator`/weather alert with enabling tools | none | `scheduler/index.ts#strictStopRuleBreach:618-638`, `#pauseOnStopRuleBreach:640-651`; `registry-work-orders.ts:2305-2306` | source-verified |
| Worked-through breach pricing | n/a (engine) | n/a | `priceSprayStopBreach` → `sprayStopBreach` on completion weather | `recordViolation(kind:'spray_drift')` + `applySprayDriftComplaints` + notice + rebook ledger | scheduler completion → `applySprayWorkOrder` | violation, notice, standing | `NOTICE-SPRAY-STOP-BREACH-<order>`; alert enabling tool `get_spray_stop_status` | debit `crop_protection`/credit `cash` = `SPRAY_STOP_COST_HOURS × SPRAY_STOP_HOURLY_COST_CENTS` | `spray-ticket-terms.ts#priceSprayStopBreach:285-337`; `crop-operations.ts:1236-1302`; `observe-alerts.ts:4478` | source-verified |
| Night compliance consequence | n/a (engine Night) | n/a | `recordSprayStopBreachViolations` parses notice message for field id | appends `spray_stop_breach` violation (once per field/day) | `sweepComplianceFilings` (Night) → `compliance.ts:322` | `extendedSystems.compliance.violations` | inspection lottery fine | 7,500c base inspection fine escalated | `compliance.ts#recordSprayStopBreachViolations:878-899`; `finance/compliance-night.ts#inspectionLotteryNight` | source-verified |
| Rebook / recovery | `activate_work_order`, `resume_work_order`, `manage_work_windows` | scheduler entries | manual resume rebinds qualified operator; paused weather orders hold | status transitions only | scheduler tick re-checks gates | order status/conditions | notice names enabling tool | none on pause | `lat.md/scheduler.md#Carry-over and resume`; `scheduler/index.ts` resume paths | source-verified + committed-artifact |

## Complete trace

**Exposed / reachable.** `stopRule` is an optional ticket field; `get_spray_stop_status` lets the agent compare a rule against a chosen day before booking (subject to stage-1 oracle/schema defects). The rule is parsed with validation (`:435-475`) and persisted on the order. **source-verified.**

**Executed — control.** `strictStopRuleBreach` (`scheduler/index.ts:618-638`) compares the rule to `weatherForSprayStop` only when `order.effectData?.kind === 'spray_field'`, a rule exists, **and** `order.strictTicketPolicy === true`. `withStrictTicketPolicy` stamps that flag only when the booking caller passed `ticketPolicy: 'strict'` (`registry-work-orders.ts:2082-2083`, `:2305-2306`), and `strictPolicyFromInput` defaults to `advisory` (`:142`). There is no run-config wiring of this flag (grep found `ticketPolicy` only in `registry-work-orders.ts`). Therefore in a standard run the scheduler never pauses for a stop breach; the agent discovers it only when `applySprayWorkOrder` settles at completion. This is T-02 (High): the control is opt-in twice over (ticket rule + strict proxy). `lat.md/compliance-trade.md:37` describes the stop-rule rework as a live priced term, but does not disclose that the pause is proxy-only. **source-verified + committed-artifact.**

**Executed — consequence.** `priceSprayStopBreach` (`spray-ticket-terms.ts:285-337`):

1. Reads observed field weather for the completion day (`weatherForSprayStop`, `:300-308`).
2. `sprayStopBreach` returns `wind`/`rain` reasons when the cutoffs are exceeded (`:260-277`).
3. Records `recordViolation(kind:'spray_drift', fieldId)` (`:318-321`).
4. Routes drift complaints with the ticket multiplier (`:322-330`).
5. Returns `stopCostHours = SPRAY_STOP_COST_HOURS = 2` (`:48`, `:335`).

`applySprayWorkOrder` posts the rebook debit (`crop_protection`/`cash`) at `SPRAY_STOP_HOURLY_COST_CENTS` (1,500c; `crop-operations.ts:1278-1302`, constant at `:129`) and emits `NOTICE-SPRAY-STOP-BREACH-<order>` once (`:1260-1277`). The notice's enabling tool is `get_spray_stop_status` (`observe-alerts.ts:4478`). **source-verified.**

**Double violation (N-05, Medium).** The settlement records a `spray_drift` violation (step 3), and the emitted notice is swept by `recordSprayStopBreachViolations` into a second `spray_stop_breach` violation (`compliance.ts:878-899`, called from `:322` in `sweepComplianceFilings`). `recordSprayStopBreachViolations` dedupes only against existing `spray_stop_breach` rows (`:879-883`), not against a same-day `spray_drift` row on the same field. Each violation draws its own Night inspection lottery fine (7,500c base, escalating). The new consequence added since the prior audit strengthens the fine but is not a control fix — consistent with the prompt's note. **source-verified.**

**Effective / honest.** The rebook debit is flat: 2 h × 1,500c = 3,000c regardless of the ticket's `stopRule`, season phase, or how large the exceedance was. `SPRAY_TICKET_REWORK_HOURS_CAP` caps only the uncalled vague-ticket draw, not the stop cost, despite `lat.md/compliance-trade.md:37` saying the stop rework is "capped by SPRAY_TICKET_REWORK_HOURS_CAP". **source-verified + committed-artifact.** (Low doc/flat-penalty drift; folded into T-04.)

**Stop weather is daily, not per-pass.** `weatherForSprayStop` reads `dailyWeather(seed, day)` then `fieldWeather` (`spray-ticket-terms.ts:245-257`); there is no phase/round coordinate, so the same day's wind/rain is used at booking, pause checks and completion. A gust within the working day is invisible to the stop rule. **source-verified.**

**Observable / recoverable.** Rejections/pauses are non-destructive: breached orders pause with specific reason `STOP_RULE_BREACHED` and enabling tools (`repair_machine`/`activate_work_order` for breakdown; `manage_work_windows` for weather). Manual `resume_work_order` rebinds a qualified operator and re-checks the same gate. **source-verified.**

**Settled / durable.** Violations and notices are persisted, invariant-guarded, and survive ticks; notice ids are stable so replays cannot mint a suffixed twin. **source-verified.**

## Stage findings

- **T-02 (High)** — automatic stop is strict-policy-only; no label-derived default rule; breach normally discovered at completion.
- **N-05 (Medium)** — one breach creates two separately fined violations.
- Low: flat 3,000c rebook debit; stop weather is whole-day; doc claims a cap that is not applied.

## Evidence labels

**source-verified** = current `src/` read; **committed-artifact** = `lat.md` claim; **runtime-probed** = none; **historical** = prompt's prior-audit note about T-02's new consequence.
