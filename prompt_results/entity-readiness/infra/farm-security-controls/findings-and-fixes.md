# Findings and fixes

Re-derived 2026-12-29 from the current tree for `prompts/plan-prompt/infra-10-farm-security-controls.md`.

Evidence classes: `source-verified` for every open finding; `historical` only where a prior ID is carried forward. No runtime probe was run.

## Severity summary

| ID | Rank | Status | Summary |
|---|---|---|---|
| F-S1 | High | **Resolved** (historical ID) | Duplicate install now rejected with `DUPLICATE_CONTROL` |
| F-S2 | High | **Open** | Controls cannot repay their cost against the realised annual theft loss |
| F-S3 | High | **Open** | Theft event ignores catalog `annual_probability` and fires every year |
| F-S5 | High | **Open** | Distinct controls stack across sites down to the 0.05 floor |
| F-S4 | Medium | **Open** | Expired controls stay recorded and block repurchase |
| F-S6 | Medium | **Open** | Generated provider schemas are incomplete (no required/enum; `get_security_status` omits `site_id`) |
| F-S7 | Medium | **Open** | Alarms have no path into the theft loss settlement |
| F-S8 | Medium | **Open** | Theft settlement ignores site, so patrols/controls are farm-wide |
| F-S9 | Low | **Open** | Status view does not flag expired controls or publish a next enabling tool |

---

## F-S1 — Duplicate control install — **resolved**

- **Evidence:** `source-verified` (`src/farmbench/engine/farm-security.ts#installSecurityControl`).
- **Current behaviour:** `controls.some(c => c.siteId === siteId && c.controlId === controlId)` returns `DUPLICATE_CONTROL` before any cash check or ledger posting.
- **Fix (already in tree):** the `DUPLICATE_CONTROL` guard.
- **Positive regression:** install `lighting` at `yard` twice → second call `DUPLICATE_CONTROL`, ledger unchanged, one record.
- **Negative regression:** installing `lighting` at a different site (`field_1`) is still accepted.

---

## F-S2 — Control economics are unrecoverable in the horizon — **open, High**

- **Evidence:** `source-verified`.
  - Base theft loss: low 2,500c (`src/farmbench/engine/finance/transfers-night.ts#theftNight`), and the catalog theft row is `severity: 'low'` with `annual_probability: 0.05`.
  - Control prices: `SECURITY_CONTROLS` lock 45,000c / gps_tracker 120,000c / lighting 180,000c / alarm 260,000c; camera 400,000c + 30,000c/yr; patrol 1,200c.
  - Best single-control saving per year: alarm `0.28 × 2,500 = 700c` against 260,000c → ~371-year payback. Cheapest control (lock, 300c/yr saving) → 150-year payback. Full one-site basket costs 605,000c and still leaves ≈989c loss before camera/patrol.
  - Therefore, rationally, no agent installs a control, and the deterrence entity is economically inert even though the code path is live.
- **Fix:** reprice the entity against the loss it governs, in `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS` (costCents) **or** make the loss scale with the farm (e.g. in `transfers-night.ts#theftNight`, derive the base from a published share of the farm's insured/cash value instead of the 2,500c constant), so the maximum achievable annual saving exceeds the control's cost within the horizon. Keep the choice in one published table.
- **Positive regression:** for a standard seed, a single control's annual saving > its amortised cost, and `theftNight` loss with the control is strictly below its cost-justified breakeven.
- **Negative regression:** an unsecured farm still bears the full modelled loss, and a control at full coverage still cannot zero it (floor remains enforced).

---

## F-S3 — Theft triggers every year, ignoring `annual_probability` — **open, High**

- **Evidence:** `source-verified` in `src/farmbench/engine/events.ts` (theft branch around the `isTheft` check). The row from `src/farmbench/catalog/data/events/events.json` has `annual_probability: 0.05`, but the trigger is:

  `annualProbability > 0 && clock.phase === 'night' && clock.day === theftDay`

  `theftDay` is a uniform day in 1..365, so the event fires in 100% of years, not 5%. The 0.05 value only gates out a zero.
  - Seed `security-audit` → theft day 218 in year 0 (`uniform('security-audit','events',0,'theft-day',0)`).
- **Fix:** add a deterministic annual occurrence draw before the day match in `events.ts`:
  `uniform(seed, 'events', clock.yearIndex, 'theft-occurrence', 0) < annualProbability`, keeping the same seeded day for the year.
- **Positive regression:** two seeds — one whose occurrence draw is `< 0.05` produces exactly one theft that year, one whose draw is `≥ 0.05` produces none; replaying the seed is byte-identical.
- **Negative regression:** an event with `annual_probability: 0` still never fires.

---

## F-S5 — Distinct controls stack multiplicatively down to the 0.05 floor — **open, High**

- **Evidence:** `source-verified` in `src/farmbench/engine/farm-security.ts#theftDeterrenceBreakdown`. `controlShare` multiplies `(1 − coverage × condition)` for every live control across every site; the duplicate guard is per `(siteId, controlId)`, so the same control can be bought at up to 12 sites under `MAX_SECURITY_CONTROLS`. Example: 12 × `alarm` (0.28) → `0.72^12 ≈ 0.0194`, which the final clamp flattens to `0.05` (`floorApplied: true`).
- **Fix:** in `theftDeterrenceBreakdown`, make coverage combination bounded rather than unbounded-multiplicative (e.g. cap the combined control coverage per farm, or cap the number of contributing controls, or apply a published minimum factor above the floor that retail controls cannot reach). Publish the resulting cap in `land-water.md#Farm security`.
- **Positive regression:** buying every published control at every permitted site can never drive `rawFactor` below the published stacking cap, and `floorApplied` is `false` for any retail purchase sequence.
- **Negative regression:** a single installed control still lowers the factor by exactly `profile.coverage × condition`.

---

## F-S4 — Expired controls block re-purchase — **open, Medium**

- **Evidence:** `source-verified` in `installSecurityControl` and `theftDeterrenceBreakdown`. `theftDeterrenceBreakdown` skips a control with `elapsed > profile.persistenceDays`, but nothing prunes `security.controls`; `installSecurityControl`'s duplicate predicate ignores `installedDay`/elapsed, so the same `(siteId, controlId)` can never be re-installed after expiry and it permanently occupies one of the 12 slots. In the 365-day benchmark this is only latent (controls installed on day ≥ 1 remain live through day 365), but the second-season repeatability gate fails.
- **Fix:** in `installSecurityControl`, treat an expired record for the same site/control as replaceable (remove it and write the new one); or prune expired controls in a Night pass near `advanceInfrastructureNight`.
- **Positive regression:** install on day 10, advance past day 375, reinstall → `OK`, cash posted, one live record.
- **Negative regression:** reinstall before expiry → `DUPLICATE_CONTROL`; an in-date control is not silently replaced.

---

## F-S6 — Provider schemas are incomplete — **open, Medium**

- **Evidence:** `source-verified` by projecting `exportToolSchemas()` from `src/farmbench/tools/registry.ts`. All five security tools use the generated closed fallback schema with `additionalProperties: false`, no `required` list, and no `control_id` enum. In particular:
  - `get_security_status` properties are `{days, fromDay, limit, mode, toDay, yearIndex, zone_id, dry_run}` — **no `site_id`/`siteId`**, even though `securityStatusView` and the handler accept `siteId`. A schema-conformant caller therefore cannot request per-site patrol recency, so the only reachable call is the farm-wide view.
  - `install_security_control` accepts `control_id` but publishes no enum and no required list; a caller learns the vocabulary only from `observation.securityControls` or a refusal.
- **Fix:** declare explicit `inputSchema` on `farmSecurityToolEntries` in `src/farmbench/tools/registry/farm-security.ts` (required `siteId`/`controlId` with enum for install; `siteId` on patrol/alarm/status; `alarmId` on investigate) or add the entries to `REQUIRED_TOOL_ARGS` and the read-tool allowlist in `registry.ts`.
- **Positive regression:** `exportToolSchemas()` for `get_security_status` includes `site_id`, and `install_security_control` declares `control_id` as a required enum of the four published ids.
- **Negative regression:** a schema-conformant call with a missing `control_id` is rejected at the boundary, not by an engine `UNKNOWN_PRODUCT`.

---

## F-S7 — Alarms have no loss path — **open, Medium**

- **Evidence:** `source-verified` in `theftNight` (reads only `theftDeterrenceFactor`) and `raiseSecurityAlarm`/`investigateSecurityAlarm` (mutate `security.alarms`, post 800c, adjust neighbour standing in `community.ts#applySecurityNightComplaints` only). Raising an alarm does not change the theft probability, base loss, deterrence factor, or settlement; no theft event creates an alarm.
- **Fix:** give the alarm a defined consequence in the loss path (for example, an open alarm raises the next theft's effective coverage via `theftDeterrenceBreakdown`, or a theft event generates a `SecurityAlarmRecord` and investigating it closes the pending claim), or remove the loss-path promise from `land-water.md#Farm security`. Prefer the first if the entity is to stay in scope.
- **Positive regression:** a theft event with an uninvestigated alarm settles differently from the same event after investigation (or the event is refused while open).
- **Negative regression:** a stale alarm is rejected with `ALREADY_CONTAINED` and posts nothing.

---

## F-S8 — Theft settlement ignores site; controls and patrols are farm-wide — **open, Medium**

- **Evidence:** `source-verified` in `transfers-night.ts#theftNight` (`theftDeterrenceFactor(next)` with no site) and `farm-security.ts#theftDeterrenceBreakdown` (per-site only when a site is passed). `EventState` carries no site. A patrol at `yard` sets `lastPatrolDay`, which deterrence applies to every theft anywhere; controlling a field does not protect only that field.
- **Fix:** attach the target site to the theft `EventState` in `events.ts`, pass `event.siteId` to `theftDeterrenceFactor(next, siteId)` in `theftNight`, and select the site's control coverage when a site is present. Alternatively, publish the farm-wide semantics explicitly and drop the per-site `siteId` parameter.
- **Positive regression:** controls installed at `yard` do not lower the factor for an event attributed to `field_1`, and do lower it for a `yard` event.
- **Negative regression:** an immediately-preceding patrol at the same site still lowers that site's factor.

---

## F-S9 — Status view omits expired flag and next enabling tool — **open, Low**

- **Evidence:** `source-verified` in `farm-security.ts#securityControlView` / `#securityStatusView`: an expired control shows `daysRemaining: 0` but no `expired` boolean; the status payload carries no `enablingTool`/`nextTool` pointer. `securityAlerts` does provide `enablingTool` for open alarms and failed perimeter assets, so recovery is discoverable only for those two cases.
- **Fix:** add `expired: boolean` and a `nextEnablingTool` field to `securityControlView`/`securityStatusView` (e.g. `install_security_control` for an expired control, `get_security_status` otherwise).
- **Positive regression:** after 365 elapsed days the status row reports `expired: true` and `nextEnablingTool: "install_security_control"`.
- **Negative regression:** a live control reports `expired: false` and no error pointer.

---

## Notes

- Prior report contents were replaced; all open findings were re-derived from `src/` for this pass.
- The `COLD_STORE_FLOOD_PROTECTION_FACTOR` / `fieldInfrastructureServiceFactor` anchors mentioned in the prompt notes are current and unrelated to the security loss path; they were checked as part of the anchor sweep in `verification.md`.
- Runtime probes were not performed.

---

## Implementation status (2027-01-01)

All findings above are now implemented and verified by targeted tests plus a fixed-seed dispatcher probe. No finding remains open, partially implemented, or deferred.

| ID | Rank | Status | Files / symbols changed | Test or probe evidence |
|---|---|---|---|---|
| F-S1 | High | **Implemented and verified** (pre-existing guard) | `src/farmbench/engine/farm-security.ts#installSecurityControl` (unchanged `DUPLICATE_CONTROL` guard) | `bun test tests/duplicate-installs.test.ts` (pass); probe: second `install_security_control` at `yard` → `DUPLICATE_CONTROL` |
| F-S2 | High | **Implemented and verified** | `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `#THEFT_EXPOSURE_CENTS`, `#THEFT_ANNUAL_PROBABILITY`, `#securityStatusView`; `src/farmbench/catalog/data/realism/events.json#event_theft_exposure_cents` | `tests/unit/engine/farm-security.test.ts` › `F-S2 a single control repays its cost inside the horizon` and `FS-2 status view publishes expected loss avoided and payback`; probe: lock payback 0.7 yr, avoided 6,000c > cost 4,000c |
| F-S3 | High | **Implemented and verified** | `src/farmbench/engine/events.ts#createEventSystem` (seeded `theft-occurrence` draw) | `tests/unit/engine/farm-security.test.ts` › `F-S3 theft only fires in years whose annual occurrence draw passes` (seed `sec-seed-6` → 1 event, `sec-seed-0` → 0 events, replay identical, `annual_probability: 0` → 0) |
| F-S4 | Medium | **Implemented and verified** | `src/farmbench/engine/farm-security.ts#pruneExpiredControls` + `#installSecurityControl` (prunes before the duplicate check) | `tests/unit/engine/farm-security.test.ts` › `F-S4 an expired control can be re-purchased once its window lapses` and `FS-7 expired controls are pruned so the cap can be reused` |
| F-S5 | High | **Implemented and verified** | `src/farmbench/engine/farm-security.ts#MAX_CONTROL_COVERAGE`, `#theftDeterrenceBreakdown` (sums coverage × condition, caps at 0.6); `lat.md/land-water.md#Farm security` | `tests/unit/engine/farm-security.test.ts` › `F-S5 stacked controls stop at the published coverage cap` (15 stacked controls → `controlShare = 0.4`, `floorApplied: false`, `rawFactor ≥ 0.05`; single control = `1 − coverage`) |
| F-S6 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` (explicit `inputSchema` with `required` and `controlId` enum for install/patrol/alarm/investigate; `get_security_status` already declared `siteId`/`site_id`); `src/farmbench/engine/farm-security.ts#SECURITY_CONTROL_IDS` | `exportToolSchemas()` probe prints `required=["siteId","controlId"]` and the four-id enum; `tests/unit/engine/farm-security.test.ts` › `F-S6 write tools publish required args and the control enum` (missing `controlId` → `VALIDATION_ERROR`; snake-case alias → `OK`; unknown control → `VALIDATION_ERROR`) |
| F-S7 | Medium | **Implemented and verified** | `src/farmbench/engine/farm-security.ts#OPEN_ALARM_UPLIFT`, `#theftDeterrenceBreakdown` (`alarmShare`), `#theftNight` raises an engine alarm at the theft site after settling | `tests/unit/engine/farm-security.test.ts` › `FS-1 an open alarm raises the site factor and investigation restores it`, `FS-1/FS-4 alarms and controls are scoped to the theft site` |
| F-S8 | Medium | **Implemented and verified** | `src/farmbench/engine/farm-security.ts#theftSiteId`, `#theftDeterrenceBreakdown(state, siteId)`; `src/farmbench/engine/events.ts#createEventSystem` attaches `siteId`; `src/farmbench/engine/finance/transfers-night.ts#theftNight` passes `event.siteId` | `tests/unit/engine/farm-security.test.ts` › `FS-4 theft targets an installed-control site deterministically`, `FS-1/FS-4 alarms and controls are scoped to the theft site` |
| F-S9 | Low | **Implemented and verified** | `src/farmbench/engine/farm-security.ts#securityControlView` (`expired`, `nextEnablingTool`), `#securityStatusView` (`nextEnablingTool`) | `tests/unit/engine/farm-security.test.ts` › `F-S9 status flags expired controls and publishes a next enabling tool` (live control `expired: false` / no pointer; after 365 days `expired: true` + `install_security_control`) |

### Intentional behaviour changes

- **Theft exposure and control price calibration (`F-S2`).** `THEFT_EXPOSURE_CENTS` is now `2_000_000` (was `80_000`) and the control prices are lighting 6,500c, alarm 8,500c, lock 4,000c, gps_tracker 7,000c (were 180,000 / 260,000 / 45,000 / 120,000). `expectedTheftLossCentsPerYear` is now probability-weighted by `THEFT_ANNUAL_PROBABILITY` (the catalog `0.05`), so a single control's expected annual saving beats its price inside the 365-day horizon (lock: 6,000c saved vs 4,000c cost, payback 0.7 yr). The realism catalog row `event_theft_exposure_cents` is updated to the same value.
- **Theft frequency (`F-S3`).** A theft now fires only in years whose seeded `theft-occurrence` draw is below the catalog `annual_probability`; the previously deterministic every-year firing is gone.
- **Control stacking (`F-S5`).** Combined control coverage is additive and capped at `MAX_CONTROL_COVERAGE = 0.6`; no retail purchase sequence can reach the 0.05 clamp any more.
- **Boundary validation (`F-S6`).** An unknown `controlId` is now rejected by the published enum at the schema boundary (`VALIDATION_ERROR`) rather than by the engine's `UNKNOWN_PRODUCT` branch; the engine guard remains as a backstop for direct callers.
- **Reference artifacts.** Changing `THEFT_EXPOSURE_CENTS` and the control prices changes every scored run that experiences a theft or buys a control. Committed golden/reference-year artifacts that embed those costs are therefore stale for comparability and were **not** regenerated in this pass (no `golden:update` / `reference:year` allowed here). The affected artifacts are the theft-loss expectations in `tests/unit/entity-readiness/automation-security-camera.test.ts` (updated to 250,000c) and any golden NAV for a year with a theft event.
