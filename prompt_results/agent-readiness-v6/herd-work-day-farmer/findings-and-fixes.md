# Findings and fixes — herd-work-day farmer (v6 re-run)

**Ranking scale** (prompt §6): Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; Medium = partial mechanic, hidden state, material agent friction; Low = localized schema/document/helper drift.

**Counts: Critical 0 · High 3 · Medium 4 · Low 2 · total open 9.** Ranking is by severity, then by stage order. Every claim is **source-verified** from the current tree; none is `runtime-probed`. No dispatcher probe or live provider was authorized or run.

## High

### HWM-03 — Provider schema and prompt cheat-sheet cannot express a muster booking
**Severity: High · Status: open · Evidence: source-verified**

`manage_herd_work` has one registry entry, but it is a generated-schema tool with no declared `inputSchema`. `src/farmbench/tools/registry.ts#fallbackInputSchema` narrows keys with `#mutationToolArgKeys`, which keeps only words appearing in the tool description/name/action. The description contains "herd", "session", "product(s)", "drench", "weigh", "trim" but **not** `kind`, `day`, `fec`, `operator`, or `skill`. Therefore the provider-facing closed schema exposes essentially `action|verb`, `herd_id`, `session_id`, `product_id` (plus `dry_run`), while the handler reads `kind`, `day`, `sessionId`, `product`, `fecEpg`, `daysSinceFec`, `operatorId`, `skill`. The text-only cheat sheet `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS` renders `manage_herd_work(herdId,sessionId)` — no `action`, `kind`, `day`, or `product`. There are also no `CONDITIONAL_REQUIRED_TOOL_ARGS` for this multi-action tool, so an empty `{}` call is schema-valid and only fails inside the handler. Dispatch validation uses the broad `validationInputSchema`, so a caller who guesses the keys still works — but the advertised surface is materially misleading and a schema-constrained native caller cannot schedule a muster.

**Exact fix.**
1. In `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries`, declare `inputSchema` on the tool: `type:'object'`, `additionalProperties:false`, properties `action`/`verb` (enum `schedule|weigh|trim|hoof_trim|drench|status`), `herdId`/`herd_id`, `kind` (enum `hoof_trim|weigh|drench|trim`), `day` (`integer`, 1..365), `sessionId`/`session_id`, `product`/`product_id`, `operatorId`/`operator_id`; keep `fecEpg`/`daysSinceFec` out of the declared properties (they are echo-only at the handler) or declare them with `readOnly`-style descriptions.
2. In `src/farmbench/tools/registry.ts#CONDITIONAL_REQUIRED_TOOL_ARGS`, add a `manage_herd_work` rule with action-scoped groups: `schedule` → `[['herdId','herd_id'],['kind']]`, `weigh|trim|hoof_trim|drench` → `[['sessionId','session_id']]`, `drench` additionally `[['product','product_id']]`, matching `#conditionalRequiredClauses`.
3. In `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS`, change the entry to `['action','herdId','kind','day','sessionId','product']`.

**Regression scenarios.** Positive: `exportToolSchemas()` shows `kind`/`day` properties and a `manage_herd_work action=schedule herdId=<id> kind=weigh day=7` call is accepted at the boundary and returns a session id. Negative: `{}` and `action=schedule` without `kind` fail in `validateToolArgs` with named `required` paths; `kind='bogus'` is rejected before the handler.

### HWM-04 — Mustered drench reports efficacy but never realizes it
**Severity: High · Status: open · Evidence: source-verified**

`src/farmbench/engine/herd-work.ts#runDrenchDecision` computes `outcome = drenchEfficacy(...)` and returns `data.efficacy/resistanceRisk/note`, but the returned state only adds `treatments`, `drenchResistance`, `lastDrenchProduct`, session completion and a direct chore. It never changes `healthPct`, `parasiteProgramme.fecEpg`, paddock parasite load, or a `deworm` care record. The sibling public path `src/farmbench/tools/livestock/registry-livestock-parasites.ts#drench` explicitly applies `healthPct += round(efficacy*2)` and stamps `drenchPlanId`. Consequently the persona pays 2,000¢ for a mustered "FEC-directed drench" whose advertised 0.95 clean-out has no production effect; only the resistance accumulator and a withdrawal block change. `recordCareTask(state, herdId, 'deworm')` is also skipped, unlike the hoof-trim path which calls `recordCareTask(...,'foot_trim')` at `src/farmbench/engine/herd-work.ts:457`. This is an advertised capability that is effectively dead in the muster tree.

**Exact fix.** In `src/farmbench/engine/herd-work.ts#runDrenchDecision`, after computing `outcome`, build the livestock update as: `{...item, treatments:[...], healthPct: Math.min(100,(item.healthPct ?? 100) + Math.round(outcome.efficacy*2)), ...(outcome.efficacy>=0.9 && targeted ? {parasiteProgramme:{...(item.parasiteProgramme ?? {}), fecEpg: 0}} : {})}` (where `targeted = outcome.efficacy>=0.9`), call `recordCareTask(chore.state, herd.id, 'deworm', clock)` before the livestock map, and echo `healthPct`, `healthGain`, and `burdenCleared` in `data`. Use `drenchEfficacy`'s `note` to keep blind repeats from claiming a clean-out.

**Regression scenarios.** Positive: a fresh FEC ≥200 with a rotated `wormer` yields `efficacy≈0.95`, `healthGain=2`, `burdenCleared:true`, and a `deworm` care stamp. Negative: a blind repeat under refugia changes resistance but `healthGain` is at most 1 and `burdenCleared:false`; withdrawal still blocks sale for the product's `defaultWithdrawalTicks`.

### HWM-05 — Restricted-product and dose-precision gate bypassed by mustered drench
**Severity: High · Status: open · Evidence: source-verified**

`runDrenchDecision` accepts any `productId` in `TREATMENT_PRODUCT_RULES`, including `controlled-sedative` (restricted) and `mastitis-antibiotic`, after only a species-compatibility check. The authoritative gate `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` refuses restricted products without a vet script (`VET_SCRIPT_REQUIRED`) and grades dose bands, but has no caller in the herd-work path (source-verified grep: only its own definition and the husbandry treatment tool). Thus a mustered drench can record a controlled-sedative treatment with a 120-tick withdrawal without a script, a major compliance gap.

**Exact fix.** In `src/farmbench/engine/herd-work.ts`, import `assessTreatmentPrecision`, `RESTRICTED_PRODUCTS` and `vetScriptFor`; after the `rule` species check in `runDrenchDecision`, call `assessTreatmentPrecision({speciesId: herd.speciesId, product, vetScriptId: vetScriptFor(state, herd.id, 'vet_visit')?.id})` and return its `code` when `allowed` is false; additionally restrict accepted `product` values to anthelmintic labels (`wormer`) unless a scripted, on-label product is explicitly permitted. Expose `complianceCode` in `data`.

**Regression scenarios.** Positive: `product='wormer'` on sheep with a fresh FEC passes and records `complianceCode:'TREATMENT_OK'`. Negative: `product='controlled-sedative'` without a live vet script returns `VET_SCRIPT_REQUIRED` with an enabling-tool hint and leaves sessions, treatments and cash unchanged.

## Medium

### HWM-01 — Booking posts cost without a queued work order or activation path
**Severity: Medium · Status: open (historical HW-01) · Evidence: source-verified**

`src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` posts a balanced `labor`/`cash` entry at booking and creates a muster record; it never touches `state.workOrders`. `advanceHerdWorkNight` only warms the fridge; no Night/system pass completes sessions. Completion is entirely at the discretion of a later `weigh|trim|drench` call, so a booked-and-never-run session is charged in full. This is recorded as Medium per the prompt's own post-remediation note.

**Exact fix.** In `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay`, after creating `session`, also create a proposed work order through the scheduler's published builder used by `start_work_order` (with `herdId`, `kind`, `dueDay=scheduledDay`, `activationTool:'activate_work_order'`), and echo `workOrderId` plus `activationPath` in `data`. Move the `postLedgerEntry` block into a shared `completeHerdWorkSession` helper called by all three completion functions, keyed with `postOnceKeyedLedgerEntry(..., 'herdwork:'+session.id)`, so cash moves once at completion; keep `INSUFFICIENT_FUNDS` validation at booking.

**Regression scenarios.** Positive: booking returns a proposed work order visible in `get_work_orders` naming `activate_work_order`; completing the session posts 1,500¢ once. Negative: an invalid/past-day booking creates no order and no ledger row; replaying the same call id posts once; abandoning a booked session leaves no unreconciled debit.

### HWM-02 — Caller skill ignored but not echoed on success; `operatorSkill` mislabelled
**Severity: Medium · Status: open (historical HW-02) · Evidence: source-verified**

`src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` computes `ignoredOperatorArgs` from `skill`/`operatorSkill` but reports only `['skill']` even when the caller supplied `operatorSkill`, and includes that echo only in the `OPERATOR_NOT_QUALIFIED` failure path. Successful mutating calls return no `ignoredArgs`, so the discarded skill value is silent. Dispatcher `callerAttestationIgnoredArgs` does not cover `skill`, so the boundary does not echo it either.

**Exact fix.** In the `invoke` function, build `ignoredOperatorArgs` by checking `skill` and `operatorSkill` independently and preserving the actual key names; spread `...(ignoredOperatorArgs.length === 0 ? {} : {ignoredArgs: ignoredOperatorArgs})` into the `OK` data of `schedule`, `weigh`, `trim|hoof_trim`, `drench` and into all failure data paths.

**Regression scenarios.** Positive: owner supplies `operatorSkill:0.9` to a weigh call → `OK` with `ignoredArgs:['operatorSkill']`. Negative: a named non-stockperson operator → `OPERATOR_NOT_QUALIFIED` with `enablingTool:'manage_workforce'` and the same correctly named `ignoredArgs`.

### HWM-06 — Programme FEC interval (90 days) exceeds drench FEC validity (60 days)
**Severity: Medium · Status: open · Evidence: source-verified**

`src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS.fec.intervalDays` is 90, but `src/farmbench/engine/livestock-husbandry.ts#FEC_VALID_DAYS` is 60 and `drenchEfficacy` only calls a drench "targeted" when `daysSinceFec ≤ 60 && fecEpg ≥ 200`. A farmer who follows the scheduled 90-day FEC interval therefore presents a stale FEC for the last 30 days of every cycle and gets the blind-drench branch. Early repetition is possible (`run_herd_diagnostic allowEarly=true` in `src/farmbench/tools/registry/herd-health.ts`) but is not advertised in that tool's description nor in the herd-work status result, so the enabling path is hidden.

**Exact fix.** Set `HEALTH_TASKS.fec.intervalDays = FEC_VALID_DAYS` (60) by importing the authority into `herd-health-programme.ts`, or raise `FEC_VALID_DAYS` to 90 and update `derivedFec`'s validity note; add `allowEarly` to the `run_herd_diagnostic` description and publish the active `fecValidDays` and next FEC due day in `manage_herd_work status` data.

**Regression scenarios.** Positive: an FEC at day 1 and a repeat at day 61 keep `daysSinceFec≤60`; a subsequent rotated drench returns the targeted note and 0.95 efficacy. Negative: a day-90 repeat without `allowEarly` returns `TASK_NOT_DUE` with `nextDueDay`; a drench on a day-80 FEC returns the blind-drench note and no clean-out.

### HWM-07 — `status` does not name the next session; `namedDeadlines` omits muster sessions
**Severity: Medium · Status: open · Evidence: source-verified**

`src/farmbench/tools/registry/herd-work.ts` `case 'status'` returns sessions plus `alerts: herdWorkAlerts(state).map(a=>a.id)` — IDs only, so the result never says which session is next or which action to call. `src/farmbench/engine/observe-alerts.ts#namedDeadlines` has no herd-work branch, so due musters never enter the deadline list; only the event alerts (merged at `src/farmbench/engine/observe-views.ts:5073`) carry `enablingTool:'manage_herd_work'`. The prompt explicitly requires status to name the next session/enabling tool.

**Exact fix.** In the `status` case, add `nextSession` (earliest active session by absolute due ordinal, with `id`, `kind`, `herdId`, `dueDay`, `action='manage_herd_work'`) and `enablingTool:'manage_herd_work'`, replacing bare alert-ID projection with `{id, code, message, enablingTool, deadlineDay}` rows. In `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, push `herdwork:<session.id>` rows for active `herdWork.sessions` with `dueYearIndex`/`dueDay` and `enablingTool:'manage_herd_work'`, reusing `daysUntilYearDay`.

**Regression scenarios.** Positive: after booking a day-7 weigh, `status` returns `nextSession.kind='weigh'`, `dueDay=7`, `enablingTool='manage_herd_work'`; observation deadlines include the same row. Negative: with no seam or no active sessions, `nextSession` is `null` and no stale herd-work deadline is published.

## Low

### HWM-08 — Documented 56-tick drench withdrawal disagrees with product-specific rule
**Severity: Low · Status: open · Evidence: source-verified**

`lat.md/livestock-systems.md#Herd-work days` (line 219) states the drench path "records a 56-tick (14*4) withdrawal". `src/farmbench/engine/herd-work.ts#runDrenchDecision:539` actually uses `rule.defaultWithdrawalTicks ?? 56`; the `56` fallback is unreachable because unknown products are rejected at line 501. Real values are 48 (wormer/antibiotic), 72 (antibiotic-la), 96 (mastitis-antibiotic), 120 (controlled-sedative). An agent planning sale timing from the doc can misjudge the withdrawal block by up to 64 ticks.

**Exact fix.** Update `lat.md/livestock-systems.md#Herd-work days` to say the withdrawal is `TREATMENT_PRODUCT_RULES[product].defaultWithdrawalTicks`; remove the dead `?? 56` from `runDrenchDecision` and return a named `HERD_WORK_DRENCH_WITHDRAWAL_FALLBACK_TICKS` constant only if an unlisted-product path is ever permitted.

**Regression scenarios.** Positive: a `wormer` drench reports and persists 48 withdrawal ticks, and a sale on tick+47 is blocked / tick+48 allowed. Negative: a doc/schema check no longer finds the literal "56-tick" claim, and no handler path can produce a 56-tick product rule.

### HWM-09 — Herd-work alert `deadlineDay` is an absolute ordinal, not a day-of-year
**Severity: Low · Status: open · Evidence: source-verified**

`src/farmbench/engine/herd-work.ts#herdWorkAlerts` sets `deadlineDay: session.scheduledYearIndex*365 + session.scheduledDay`, whereas other deadline producers convert to day-of-year (e.g. `src/farmbench/engine/observe-alerts.ts:2282`). Within the standard 365-day horizon (`yearIndex=0`) the values coincide, so this is localized drift that would misrender if a multi-year horizon is used.

**Exact fix.** In `herdWorkAlerts`, compute `((dueOrdinal - 1) % 365) + 1` for `deadlineDay` and keep the full ordinal in a separate `dueOrdinal` field, or add explicit `dueYearIndex`/`dueDay` and use `daysUntilYearDay`.

**Regression scenarios.** Positive: a session due year 0/day 7 publishes `deadlineDay=7`. Negative: a year 1/day 7 session publishes `deadlineDay=7` with `dueYearIndex=1`, not `372`.

## Resolved since prior audit (historical IDs; verified against current source)

The target folder had no prior report at the start of this re-run, so these are verified from the prompt's post-remediation notes plus current source only. Evidence class for the resolution claims: **source-verified**; the pre-fix behavior is **historical**.

- **HW-04 (historical) — resolved.** `src/farmbench/engine/livestock-depth.ts#feedHazardLotNotice` calls `feedHazardTrigger(ingredient, amountKgPerHead)` at line 129 and builds its id with `uniqueNoticeId`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` calls `feedHazardLotNotice` at line 1474 with `alreadyPosted` derived from the same hazard id. The trigger now has a live production caller.
- **HW-05 (historical) — resolved.** `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG` is species-specific (600/600/500/80/100/2/2) and `runWeighSession` uses it as the fallback; `src/farmbench/engine/herd-work.ts:35` re-exports `vaccineEfficacy` from `vaccine-efficacy.ts` (registry imports from that barrel); `advanceHerdWorkNight` is called inside `src/farmbench/engine/labor-system.ts#runNightDomainPasses` at line 547 in both owner-only and hired-labour Night branches.
- **HWD-05 (historical) — resolved.** `src/farmbench/engine/herd-work.ts#pruneCompletedHerdSessions` retains only the newest completed sessions that fit beside active ones; `scheduleHerdWorkDay` calls it before appending a new session, and `assertHerdWorkState` enforces `sessions.length≤24`.
- **HW-01 / HW-02 (historical) — still open**, carried here as HWM-01 and HWM-02 with the same Medium severity and stronger exact fixes.
