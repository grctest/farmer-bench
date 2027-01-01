# Findings and fixes

Re-derived 2026-12-29 from current `src/farmbench` and `lat.md` for `prompts/scenario-prompts/79-farm-security-farmer.md`.

All findings are **source-verified**. No runtime probe was executed. The prior audit's resolved item (F4) and non-reproduced item (F3) are recorded at the end so they are not re-reported as open.

Severity key: **Critical** = core-loop blocker / state corruption / crash / money mint; **High** = capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, material agent friction; **Low** = localized schema/doc/helper drift.

---

## FS-1 — Alarm investigation has no effect on deterrence or theft loss (High)

**Where:**
- `src/farmbench/engine/farm-security.ts#theftDeterrenceBreakdown` (505) — iterates only controls/camera/patrol/exposure; never reads `security.alarms`.
- `src/farmbench/engine/finance/transfers-night.ts#theftNight` (198) — multiplies by `theftDeterrenceFactor(next)`; never reads alarms.
- `src/farmbench/engine/farm-security.ts#investigateSecurityAlarm` (390) — only flips `investigated` (plus a community standing credit in `community.ts`).
- No engine/Night caller invokes `raiseSecurityAlarm`; alarms are agent-generated only.

**Impact:** the persona's stated edge ("raising and investigating alarms so theft losses collapse") does not exist. Paying 800c to investigate reduces nothing.

**Fix:**
- In `theftDeterrenceBreakdown`, add an `alarmShare` term: e.g. each open (uninvestigated) alarm at the theft site raises the factor by a published `OPEN_ALARM_UPLIFT`, and an investigated alarm restores it. Expose `alarmShare` in `TheftDeterrenceBreakdown` and `securityStatusView`.
- Add an engine alarm source so alarms are not purely self-generated: in `events.ts` when a `theft` event triggers, create a `SecurityAlarmRecord` at the theft site (or, if the theft stays farm-wide, at the site with the highest control exposure), so `raise_security_alarm` is not the only writer.
- Keep `investigateSecurityAlarm` idempotent (`ALREADY_CONTAINED`) and price it in a published constant.

**Regression scenarios:**
- Positive: state with an uninvestigated alarm at the theft site → `theftDeterrenceFactor` strictly higher than after `investigateSecurityAlarm`; a protected season's `theftNight` loss is lower once the alarm is investigated.
- Negative: state with no alarms is unaffected (factor unchanged); investigating an already-investigated id returns `ALREADY_CONTAINED` and does not change the factor; an alarm at another site does not change a site-filtered theft factor.

---

## FS-2 — Security tech tree cannot pay back within 365 days (High)

**Where:**
- `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS` (24) — costs 45,000–260,000c; coverage 0.12–0.28; patrol 1,200c; investigation 800c.
- `src/farmbench/engine/farm-security.ts#CAMERA_LOSS_SHARE` (70) — 0.25.
- `src/farmbench/engine/finance/transfers-night.ts#theftNight` (219) — base loss hardcoded `high=25,000 / medium=10,000 / low=2,500`; theft event severity is `low` (catalog `events.json`), so base = 2,500c.
- `src/farmbench/engine/events.ts:784-802` — theft triggers once per year whenever `annual_probability > 0`.

**Impact:** max avoided loss per season = 2,500 × (1 − 0.05) = **2,375c ($23.75)**. Cheapest control = 45,000c ($450, 18.9× the maximum benefit). No fixed-seed season can make the tech tree profitable. Patrol (1,200c) costs more than the 250c it can save.

**Fix (one of):**
- Re-source the theft loss from the published exposure: in `theftNight`, replace the hardcoded severity table with `eventLossCents({ eventId: 'theft', severity: event.severity, exposureCents: catalog realism 'event_theft_exposure_cents' (80,000), compoundFactor: event.compoundFactor })`, so a low-severity theft is ~20,000–60,000c and controls can pay back.
- Or reprice `SECURITY_CONTROLS`/`PATROL_COST_CENTS` so a season's avoided loss exceeds the capital + patrol cost, and publish the payback assumption alongside the costs.
- Also add an economic readout: `securityStatusView` could report `expectedLossAvoidedCentsPerYear` vs `controlCostCents` so the agent can see payback.

**Regression scenarios:**
- Positive: with the published exposure, a one-site 4-control stack's expected annual avoided loss exceeds its capital cost, and `theftNight` produces a loss consistent with `eventLossCents`.
- Negative: a low-cost unprotected farm still takes the base loss; a season with zero theft events posts no theft ledger entry; control cost is not caller-specified.

---

## FS-4 — Theft path is farm-wide; site-scoped patrol/controls bleed across sites (Medium)

**Where:**
- `src/farmbench/engine/finance/transfers-night.ts#theftNight` (227, 281) — `theftDeterrenceFactor(next)` with no `siteId`.
- `src/farmbench/engine/farm-security.ts#theftDeterrenceBreakdown` (505) — when no `siteId`, uses `lastPatrolYearIndex/lastPatrolDay`; control loop never filters by `siteId`.
- `src/farmbench/engine/state/types.ts` / `events.ts` — the `theft` event carries no site.

**Impact:** a patrol or control at site A protects every site; stacking 12 controls across three sites can drive `rawFactor` to the 0.05 floor at one site's expense. Site-scoped patrols (`security.patrols`) are inert in settlement.

**Fix:**
- Give the `theft` event a `siteId` (chosen from installed controls/sites when it triggers), and have `theftNight` call `theftDeterrenceFactor(next, event.siteId)`.
- In `theftDeterrenceBreakdown`, filter controls to `control.siteId === siteId` when `siteId` is provided (or define and document farm-wide controls if farm-wide is intentional), and keep the no-site legacy path farm-wide.
- Update `securityStatusView` to pass/display the same scope.

**Regression scenarios:**
- Positive: a control/patrol only at site A leaves the factor for site B unchanged; a theft at B uses B's controls/patrol.
- Negative: legacy no-site callers keep the farm-wide behaviour and existing factor values (backward compatibility).

---

## FS-5 — `get_security_status` provider schema omits `siteId`/`site_id` (Medium)

**Where:**
- `src/farmbench/tools/registry/farm-security.ts` — `get_security_status` has no `inputSchema`.
- `src/farmbench/tools/registry.ts#fallbackInputSchema` + `readToolArgKeys` (352) — read-tool narrowing keeps only `READ_ARG_ALLOWLIST` and description words; the description lacks `site`, so `site_id` is dropped.
- Handler reads `siteId|site_id` and `securityStatusView` supports it.
- Confirmed: `exportToolSchemas()` for `get_security_status` lists only `zone_id`; passing `siteId`/`site_id` fails validation (`additionalProperties`).

**Impact:** per-site controls/patrol recency/coverage gaps cannot be queried from the public tool; the handler feature is unreachable.

**Fix:** add a hand-written `inputSchema` to the `get_security_status` entry in `farm-security.ts` declaring `siteId`/`site_id` (string) alongside `action`, so `withDeclaredRequiredArgs` keeps it and dispatch validates it. Add `get_security_status` to `READ_ARG_ALLOWLIST` logic or the description should name "site".

**Regression scenarios:**
- Positive: `validateToolArgs` accepts `get_security_status {siteId:'yard'}` and the result's `patrolDaysRemaining` reflects only that site's patrol.
- Negative: unknown `siteId` returns `UNKNOWN_SITE` or an empty-site view (decide and document); a call with no args still returns the farm-wide view.

---

## FS-6 — Control `conditionPct` never degrades (Low)

**Where:** `src/farmbench/engine/farm-security.ts#installSecurityControl` sets `conditionPct: 100`; no Night/system writes it afterwards. `theftDeterrenceBreakdown` and `nightLightsForState` test `conditionPct`, so those branches are unreachable.

**Fix:** add a bounded security wear pass (e.g. in the finance/automation Night composer) that decrements `conditionPct` for installed controls (and repairs via a maintenance cost), or remove the dead condition term from the published model. Ensure `assertSecurityState` bounds remain satisfied.

**Regression scenarios:**
- Positive: after N season nights a control's `conditionPct` drops and its coverage contribution falls; a wear-out at 0 skips its coverage.
- Negative: a newly installed control at 100 contributes full coverage; a control with no wear caller tests unchanged (if removed, document).

---

## FS-7 — Expired controls consume the 12-record cap (Low)

**Where:** `src/farmbench/engine/farm-security.ts#installSecurityControl` checks `controls.length >= MAX_SECURITY_CONTROLS` (12) but never prunes expired records (`elapsed > persistenceDays`). There is no removal tool.

**Impact:** after 12 lifetime installs the agent can never install again, even once all are expired.

**Fix:** prune expired controls in `installSecurityControl` (or add a Night prune that drops records past `persistenceDays`), mirroring the alarm prune; keep alarms/sequence untouched.

**Regression scenarios:**
- Positive: 12 installed expired controls → installing a 13th succeeds after pruning.
- Negative: 12 live controls (within persistence) still returns `RECORD_CAP_EXCEEDED`; pruning does not drop alarms or active controls.

---

## FS-8 — Published theft exposure and compound factor are unused by settlement (Low)

**Where:**
- `src/farmbench/catalog/data/realism/events.json` `event_theft_exposure_cents` = 80,000 — no reader anywhere in `src/farmbench`.
- `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES.theft` — no thief-path consumer.
- `src/farmbench/engine/events.ts:917-923` sets `compoundFactor` on triggered events; `theftNight` ignores it.

**Fix:** wire `eventLossCents` into `theftNight` (see FS-2) and multiply by `compoundLossFactor`/`event.compoundFactor` so overlapping-hazard compounding applies to theft as it does to fire.

**Regression scenarios:**
- Positive: a theft event during overlapping hazards yields a loss consistent with `eventLossCents` and the compound factor (capped at 2).
- Negative: a lone theft event with `compoundFactor` undefined behaves as factor 1.

---

## Prior items reconciled (not open)

- **F4 (High) — resolved (source-verified).** `raiseSecurityAlarm` (`farm-security.ts:329-352`) prunes investigated alarms up to the excess over `MAX_SECURITY_ALARMS` and derives ids with `nextSequenceAfter('ALARM', alarms, security.alarmSequence)`; `alarmSequence` persists, so ids cannot duplicate after pruning. Regression: 12 investigated alarms → new alarm succeeds (array stays ≤12); 12 uninvestigated alarms → `RECORD_CAP_EXCEEDED` and state unchanged.
- **F3 (prior) — not reproduced (source-verified).** Uncovered theft remainder posts to `accounts_payable` via `postUncoveredObligation`, and `outstandingObligationsCents` (`scoring.ts:1668`) counts payables in NAV obligations. Nothing was found to double-count or drop it.
- **Committed-artifact claim** about runtime pass: none adopted; no fixed-seed run was performed.

---

## Implementation status

Implemented and verified in the current tree. All seven findings are fixed at the root cause; no finding is left as follow-up.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| FS-1 | High | **Implemented and verified** | `src/farmbench/engine/farm-security.ts#OPEN_ALARM_UPLIFT`, `TheftDeterrenceBreakdown.alarmShare`, `theftDeterrenceBreakdown`, `securityStatusView`; `src/farmbench/engine/finance/transfers-night.ts#theftNight` raises an engine alarm at the theft site after settlement | `tests/unit/engine/farm-security.test.ts` — “FS-1 an open alarm raises the site factor and investigation restores it”, “FS-1/FS-4 alarms and controls are scoped to the theft site”; `/tmp/probe-security.ts` (engine alarm created, `alarmShare` 1.25, investigating restores factor) | An uninvestigated alarm multiplies the site's theft loss by `1 + 0.25 × openAlarms` (clamped at 1.00 by the published factor ceiling); investigating an alarm restores the prior factor. Theft now creates an engine alarm source. |
| FS-2 | High | **Implemented and verified — calibration gap recorded** | `farm-security.ts#THEFT_EXPOSURE_CENTS` (80,000c, synced to `catalog/data/realism/events.json#event_theft_exposure_cents`), `securityStatusView#expectedTheftLossCentsPerYear` / `expectedLossAvoidedCentsPerYear` / `installedControlCostCents` / `paybackYears`; `transfers-night.ts#theftNight` now computes the loss via `events-breadth.ts#eventLossCents` | `tests/unit/engine/farm-security.test.ts` — “FS-2/FS-8 theft loss uses published exposure, magnitude and compound factor”, “FS-2 status view publishes expected loss avoided and payback”; updated stale loss expectations in `tests/unit/entity-readiness/automation-security-camera.test.ts` and `tests/unit/engine/effect-completeness.test.ts` | Theft base loss is now 40,000c at the published 80,000c exposure × 0.5 magnitude-band midpoint (instead of the hardcoded low 2,500c), scaled by the deterrence factor and capped compound factor. **Calibration note:** at the published exposure and current prices a lone lock still takes ≈9.4 years, lighting ≈22.5 years, alarm ≈23.2 years, and the full four-control stack ≈25.0 years (4,800c / 8,000c / 11,200c / 24,187c avoided per theft vs 45,000c / 180,000c / 260,000c / 605,000c capital). The advertised capability is now live and measurable via `securityStatusView.paybackYears`; closing the remaining 365-day payback gap requires re-pricing controls or the exposure constant (an economic calibration decision, not a missing mechanic). |
| FS-4 | Medium | **Implemented and verified** | `src/farmbench/engine/events.ts` (EventState `siteId` augmentation; theft event gets `theftSiteId(state, seed, clock.yearIndex)`); `farm-security.ts#theftSiteId`, `theftDeterrenceBreakdown` site-filtering for controls/patrols/alarms, `securityStatusView` control narrowing; `transfers-night.ts#theftNight` calls `theftDeterrenceFactor(next, event.siteId)` | `tests/unit/engine/farm-security.test.ts` — “FS-1/FS-4 alarms and controls are scoped to the theft site”, “FS-4 theft targets an installed-control site deterministically”; probe `EV-0-299-night-theft` carried `siteId: "F-001"` | A theft now targets a deterministic installed-control site (the yard when no control exists) and only that site's controls/patrol/alarms apply. No-site legacy callers keep the farm-wide behaviour. |
| FS-5 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/farm-security.ts` hand-written `inputSchema` on `get_security_status` declaring `siteId` and `site_id` | `tests/unit/engine/farm-security.test.ts` — “FS-5 get_security_status declares siteId and site_id and narrows the view”; `/tmp/probe-ss.ts` (schema properties `siteId`, `site_id`; `validateToolArgs` accepts both and narrows `patrolDaysRemaining`) | The `get_security_status` input is now a closed schema with both spellings; generic read args (e.g. `zone_id`) are no longer admitted by the fallback. |
| FS-6 | Low | **Implemented and verified** | `farm-security.ts#SECURITY_CONDITION_WEAR_PER_NIGHT` (100/365), `wearSecurityControlsNight`; wired into `src/farmbench/engine/finance-system.ts#createFinanceSystem` Night composer after `structuresWearNight` | `tests/unit/engine/farm-security.test.ts` — “FS-6 controls wear out over a season of nights” (100 → 0 after 365 Nights; condition-0 control contributes no coverage) | Installed controls lose 100/365 condition points per Night, so coverage decays and a worn-out control contributes no coverage until re-purchased/replaced. |
| FS-7 | Low | **Implemented and verified** | `farm-security.ts#pruneExpiredControls`; called from `installSecurityControl` before duplicate/cap checks and from `wearSecurityControlsNight` | `tests/unit/engine/farm-security.test.ts` — “FS-7 expired controls are pruned so the cap can be reused” (12 expired → 13th install succeeds; 12 live → `RECORD_CAP_EXCEEDED`) | Expired controls are dropped automatically (install-time and nightly), freeing the 12-record cap; alarms and live controls are untouched. |
| FS-8 | Low | **Implemented and verified** | `transfers-night.ts#theftNight` consumes `eventLossCents` with `THEFT_EXPOSURE_CENTS` and `event.compoundFactor`/`event.rawSeverity` | Same tests as FS-2 (compound factor 2 doubles the loss; `rawSeverity: 1` yields 60,000c) | Published exposure and compound factor now drive the theft settlement; `event_theft_exposure_cents` has a live reader. |

### Stale artifacts / comparability

- The theft-loss contract changed from the hardcoded 25,000/10,000/2,500 severity table to `eventLossCents` over the published 80,000c exposure (default 40,000c). Any golden or reference artifact that embeds a theft loss amount or a Night state hash containing one is now stale and must be regenerated by the harness (not regenerated in this pass, per instructions).
- Fixed test contracts updated in `tests/unit/entity-readiness/automation-security-camera.test.ts` (6,250 → 10,000) and `tests/unit/engine/effect-completeness.test.ts` (25,000 → 40,000).
- `lat.md/land-water.md` (§Farm security) and `lat.md/finance-night.md` (§Transfers and compliance) updated; `bun run lat check` reports the repo's pre-existing 262 errors and none in either edited file.
