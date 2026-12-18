# Findings and fixes — farm-security farmer

Ranked Critical / High / Medium / Low. Every finding gives the current source authority to change and a paired positive and negative regression scenario. **No source, test, catalog, config or `lat.md/` file was modified by this audit.**

| ID | Severity | Status | Title |
|---|---|---|---|
| FS-1 | High | Open | Alarm investigation has no effect on deterrence or theft loss |
| FS-2 | High | Open | The security tech tree cannot pay back within 365 days |
| FS-4 | Medium | Open | `theftNight` omits `siteId`, so a patrol at site A protects site B |
| SEC-PERIMETER-OBSCURED | Medium | Open | Worn-but-unflagged fence/gate raises theft loss with no status or alert |
| SEC-CONDITION-INERT | Low | Open | Control `conditionPct` has no writer; the condition multiplier is inert |
| SEC-STATUS-SITE-SCHEMA | Low | Open | `get_security_status` exported schema does not admit `siteId`/`site_id` |
| SEC-STACK-FLOOR | Low | Open | Duplicate controls across sites can pin deterrence at the 0.05 floor |

Counts: **High 2, Medium 2, Low 3, Critical 0.**

---

## FS-1 (High, open) — Alarm investigation has no effect on deterrence or theft loss

**Claim.** The persona's stated edge is that raising and investigating alarms makes theft losses collapse. `raiseSecurityAlarm` creates a free record and a high-severity alert; `investigateSecurityAlarm` charges 800c and flips `investigated` to true. Neither action reads or writes any input of `theftDeterrenceFactor`, and `theftNight` never consults alarms. The paid response changes only the alert list, so the advertised deterrence benefit is dead. **Evidence class: source-verified.**

**Evidence.** `src/farmbench/engine/farm-security.ts#investigateSecurityAlarm` (lines ~390–438: sets `investigated: true`, posts 800c) and `#raiseSecurityAlarm` (cost 0); `#theftDeterrenceFactor` (lines ~481–523: cameras, controls, patrol, exposure only); `src/farmbench/engine/finance/transfers-night.ts#theftNight` (calls only `theftDeterrenceFactor`); `src/farmbench/engine/farm-security.ts#securityAlerts` (the only consumer of `investigated`). No caller of `security.alarms` exists in the Night financial or event path.

**Fix.** Make an investigated alarm a persisted, bounded deterrence input with a real Night consumer:
1. Add a freshness field to `SecurityAlarmRecord` (e.g. `investigatedYearIndex`/`investigatedDay`) in `src/farmbench/engine/farm-security.ts`, written by `#investigateSecurityAlarm` and validated by `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`.
2. Add one bounded term in `#theftDeterrenceFactor` for a recently investigated alarm at the theft site (e.g. ×0.9 for ≤7 days, capped at one contribution regardless of alarm count), and pass the theft site through `theftNight` (see FS-4). Do not let a free `raiseSecurityAlarm` earn the credit — only a paid investigation may.
3. Alternatively, if alarms are meant to be purely perceptual, remove the deterrence claim from the tool description in `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` and from `lat.md/land-water.md#Farm security`, and stop treating investigation as the persona's edge. A product decision must be made; today the code advertises one thing and settles another.

**Positive regression.** Seed S, 365 days: raise alarm at site A, investigate it (800c posted), then a theft at A on the same/next night realizes a strictly smaller `losses` debit than an identical run that raised the alarm but did not investigate. `get_security_status` reports the same factor the Night used.

**Negative regression.** Same seed with no alarm raised: deterrence is unchanged. Raising (but not investigating) any number of alarms does not change `theftDeterrenceFactor`. A second `investigate_security_alarm` call returns `ALREADY_CONTAINED` and posts no second 800c. Alarm cap at 12 still frees only through investigated-record pruning.

---

## FS-2 (High, open) — The security tech tree cannot pay back within 365 days

**Claim.** One low-severity theft occurs per crop year with a 2,500c base loss. Even reducing realized loss to the 0.05 floor saves at most 2,375c, while the cheapest durable control costs 45,000c and the full tree costs ~1,005,000c plus per-patrol/per-investigation charges. No single-season payback is possible, so the persona cannot turn a profit through deterrence. This is **source-derived arithmetic**, seed-independent; it is not a runtime claim. **Evidence class: source-verified (arithmetic).**

**Evidence.** `src/farmbench/catalog/data/events/events.json#theft` (`annual_probability: 0.05`, `severity: low`); `src/farmbench/engine/events.ts#createEventSystem` lines ~784–814 (the 0.05 value is used only as `annualProbability > 0`, so theft fires once every year on a seeded night); `src/farmbench/engine/finance/transfers-night.ts#theftNight` lines ~204–212 (low = 2,500c × factor); `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS` (lock 45,000c, lighting 180,000c, alarm 260,000c, gps 120,000c), `#PATROL_COST_CENTS` (1,200c), `#INVESTIGATION_COST_CENTS` (800c), `#CAMERA_LOSS_SHARE` (0.25); `src/farmbench/engine/automation-profiles.ts#security_camera` (400,000c capital, 30,000c/yr maintenance). Committed context: `docs/reference/scripted-year-baseline.json` shows all three reference seeds unprofitable (**committed-artifact**, seeds 1/2/3) — this is the generic reference path, not proof for this persona.

**Arithmetic.** Best case with camera + all four controls + fresh patrol: `0.25 × 0.8 × 0.72 × 0.88 × 0.78 × 0.9 ≈ 0.089` → loss ≈ 2,278c, avoided ≈ 2,222c. Cheapest single control: 45,000c / ≤2,375c per season ≥ 18.9 seasons. Full tree: ~1,005,000c / ~2,222c ≥ 452 seasons. A hypothetical *high* theft (25,000c) at the floor still saves ≤23,750c < 45,000c, so even re-grading the event alone would not fix payback.

**Fix.** Re-price the loop in `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `#PATROL_COST_CENTS`, `#INVESTIGATION_COST_CENTS` and `src/farmbench/engine/finance/transfers-night.ts#theftNight#lossBySeverity`, and/or raise the theft severity in `src/farmbench/catalog/data/events/events.json#theft`. A defensible target is that a disciplined season of controls + weekly patrols + paid investigations avoids more cash than it spends on a documented seed set. If deterrence is intentionally a loss-limiting rather than profit-seeking strategy, publish that scope explicitly in `lat.md/land-water.md#Farm security` and score a bounded NAV/resale asset for installed controls in `src/farmbench/engine/scoring.ts#computeNav` so the capital is not a pure expense.

**Positive regression.** Fixed seed S, 365 days, two arms through the public tool surface: protected arm installs a control at the exposed site, patrols weekly, investigates every alarm; control arm does none. Protected terminal NAV > control terminal NAV, and the difference exceeds total control + patrol + investigation cost, with a strictly smaller `losses` ledger debit on the theft night.

**Negative regression.** A season with no theft event shows only the control/patrol/investigation costs in both arms (no fabricated saving); a second season on the same seed reproduces the same deltas. Rejection paths (insufficient cash, duplicate control, capped alarms) move no cash.

---

## FS-4 (Medium, open) — `theftNight` omits `siteId`, so a patrol at site A protects site B

**Claim.** `theftDeterrenceFactor(state, siteId?)` supports a site-scoped patrol, and `runSecurityPatrol` persists both a per-site stamp and a farm-wide stamp. But the only settlement caller, `theftNight`, calls `theftDeterrenceFactor(next)` with no `siteId`, so it always reads the farm-wide `lastPatrol*`. A patrol at A therefore lowers the realized loss from a theft at B. The theft `EventState` also carries no site, so there is no way for settlement to ask for site-scoped deterrence today. **Evidence class: source-verified.**

**Evidence.** `src/farmbench/engine/finance/transfers-night.ts#theftNight` line ~211 `theftDeterrenceFactor(next)`; `src/farmbench/engine/farm-security.ts#runSecurityPatrol` lines ~306–311 (writes both farm-wide and per-site stamps); `#theftDeterrenceFactor` lines ~510–520 (site form selects `patrols[siteId]`, no-site form selects `lastPatrol*`); `src/farmbench/engine/events.ts#createEventSystem` lines ~833–870 (theft event has no `siteId` field). Static export confirms `get_security_status`'s schema also lacks `siteId` (see SEC-STATUS-SITE-SCHEMA).

**Fix.** Either (a) give theft events a persisted `siteId` at generation in `src/farmbench/engine/events.ts#createEventSystem` (a seeded site among valid sites), add `siteId` to the `EventState` seam and its invariant, and call `theftDeterrenceFactor(next, event.siteId)` in `theftNight`; or (b) delete the site argument and per-site patrol map entirely and make patrols uniformly farm-wide, updating `theftDeterrenceFactor`, `securityStatusView`, `runSecurityPatrol` and the tool descriptions so no per-site promise remains. Option (a) matches the prompt's site-scoped persona; option (b) is the smaller honest surface. Do not leave the current split where a site-scoped read exists but settlement ignores it.

**Positive regression.** Two sites A and B, one seeded theft at B: with a fresh patrol at B the factor is `base × 0.9`; with a fresh patrol at A only, the factor equals the no-patrol base. `get_security_status(siteId:'B')` reports the same factor `theftNight` applied (after SEC-STATUS-SITE-SCHEMA is fixed).

**Negative regression.** Patrolling at A does not change the loss for a theft at B; a stale (>7-day) patrol at B gives no 0.9; a theft with no valid site falls back to the farm-wide stamp with an explicit `basis`/`siteScope` disclosure rather than silently borrowing A's patrol.

---

## SEC-PERIMETER-OBSCURED (Medium, open) — Worn-but-unflagged fence/gate raises theft loss with no status or alert

**Claim.** `theftUpliftForKind` derives its uplift from `infrastructureKindFactor`, which is condition-derived and reaches its derate floor at condition ≤ `STRUCTURE_FAILED_CONDITION_PCT` even when `asset.failed` is not true. But `failedPerimeterAssetIds` — the sole source of the status view's `failedPerimeterAssetIds` and the perimeter-asset alert — filters only `asset.failed === true`. A worn-down fence/gate can therefore increase realized theft loss silently, with no status row and no alert naming a repair tool. **Evidence class: source-verified.**

**Evidence.** `src/farmbench/engine/farm-security.ts#theftUpliftForKind` (lines ~86–93: `uplift × (1 − infrastructureKindFactor(state, kind))`), `#failedPerimeterAssetIds` (lines ~109–117: `asset.failed === true`), `#securityAlerts` (lines ~605–615); `src/farmbench/engine/infrastructure-service.ts#infrastructureServiceFactor` (lines ~108–135: `conditionPct <= threshold ⇒ 0`), `#infrastructureKindFactor` (lines ~177–186); `#INFRASTRUCTURE_SERVICE_DERATES` (`fence: 0.6`, `gate: 0.7`). Example: a fence at condition 10 with `failed !== true` gives `kindFactor = 0.6`, uplift `0.35 × 0.4 = 0.14`, i.e. realized loss ×1.14, with no alert.

**Fix.** In `src/farmbench/engine/farm-security.ts`, redefine `failedPerimeterAssetIds` (or add a `deratedPerimeterAssets` view) to include any fence/gate whose `infrastructureKindFactor(state, kind) < 1`, and have `#securityAlerts` emit a medium alert with the per-asset uplift and `enablingTool: 'repair_infrastructure_asset'`. Keep `theftExposureFactor` as the single arithmetic authority; only the disclosure list changes. Update the perimeter status projection in `src/farmbench/engine/observe-views.ts#projectAssetWatch` if it uses the narrower list.

**Positive regression.** Seed S with a fence at condition just below the failure threshold and `failed: false`: `get_security_status` lists it, `get_observation` shows a medium alert naming `repair_infrastructure_asset`, and `theftExposureFactor` matches the displayed uplift.

**Negative regression.** A healthy fence/gate (`kindFactor === 1`) produces no alert and no uplift; after repair the uplift returns to zero and the alert disappears; no `theftDeterrenceFactor` change beyond the published exposure term.

---

## SEC-CONDITION-INERT (Low, open) — Control `conditionPct` has no writer

**Claim.** `SecurityControlRecord.conditionPct` is set to 100 at install and multiplied into coverage by `theftDeterrenceFactor`, and `nightLightsForState` gates night work on `conditionPct > 0`. No tool or Night pass ever decreases it, so the published condition dimension is inert for a whole season and controls never need service. **Evidence class: source-verified.**

**Evidence.** `src/farmbench/engine/farm-security.ts#installSecurityControl` line ~238 (`conditionPct: 100`), `#theftDeterrenceFactor` line ~503 (`coverage × conditionPct/100`); `src/farmbench/engine/scheduler/capacity.ts#nightLightsForState` lines ~331–335. A source-wide search finds no other write to `security.controls[].conditionPct`. `assertSecurityState` bounds the field but does not require a decay.

**Fix.** Add a published per-year/per-night condition decay for installed controls in `src/farmbench/engine/farm-security.ts` (e.g. `advanceSecurityControlsNight(state, clock)` wired into `src/farmbench/engine/systems.ts#createStandardSystems` or the Night composer), plus a priced `service_security_control` action in `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` and a status `serviceDue` field. Keep the decay bounded and deterministic, and preserve default opening hashes by no-oping when no controls exist.

**Positive regression.** After the published decay interval an installed control's `conditionPct` falls, `get_security_status` shows it and a service deadline, and `theftDeterrenceFactor` decreases by exactly the published coverage × condition change.

**Negative regression.** A farm with no controls is byte-identical across the tick; a freshly installed control is still 100 at install; servicing restores 100 and posts one balanced ledger entry; a second service call on a full-condition control is refused.

---

## SEC-STATUS-SITE-SCHEMA (Low, open) — `get_security_status` exported schema omits the site keys

**Claim.** The status handler reads `siteId`/`site_id` and computes site-scoped patrol recency and deterrence, but the generated provider schema for a read tool keeps only identity/filter/paging keys, and neither `siteId` nor `site_id` survives. A schema-driven agent cannot request the site-scoped read that the handler implements. **Evidence class: source-verified (static schema export).**

**Evidence.** `src/farmbench/tools/registry/farm-security.ts#invoke` for `get_security_status` (lines ~129–136) reads `siteId`/`site_id`; static `exportToolSchemas()` key set for the tool is `days, fromDay, limit, toDay, yearIndex, zone_id, dry_run`. `src/farmbench/tools/registry.ts#readToolArgKeys` (lines ~346–379) keeps `Id`/`_id` keys only when their base word appears in the description; the status description names no site.

**Fix.** Add `siteId`/`site_id` to the status entry's advertised surface — either mention a site explicitly in the `description` so `#readToolArgKeys` keeps the keys, or declare a hand-written `inputSchema` on the `get_security_status` entry in `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` with both aliases (and `additionalProperties:false`), and mirror them in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` if needed. Dispatch already accepts the keys; only the provider view is narrow.

**Positive regression.** `exportToolSchemas()` for `get_security_status` includes `siteId`/`site_id`; a site-scoped call returns that site's `patrolDaysRemaining` and `theftDeterrenceFactor`, matching the Night value after FS-4 is fixed.

**Negative regression.** Omitting the site still returns the farm-wide view; an unknown site is handled explicitly (currently it silently falls back to the farm-wide view — decide and document which is intended) and never crashes the read tool.

---

## SEC-STACK-FLOOR (Low, open) — Duplicate controls across sites pin deterrence at the floor

**Claim.** Duplicate detection is per `(siteId, controlId)`, and controls may be installed at up to 12 sites. Coverage multiplies, so repeating a kind across sites drives the factor to the 0.05 clamp; beyond that point an additional control has zero marginal deterrence while still costing its full price. **Evidence class: source-verified (arithmetic).**

**Evidence.** `src/farmbench/engine/farm-security.ts#installSecurityControl` duplicate check (line ~222), `#MAX_SECURITY_CONTROLS = 12`, `#theftDeterrenceFactor` loop (lines ~488–504) and clamp (line ~522). Twelve lighting controls: `0.8^12 × 0.9 ≈ 0.062`; with a camera `× 0.25` → clamped to 0.05.

**Fix.** Apply diminishing returns or a per-kind global cap in `#theftDeterrenceFactor` (for example, credit only the best control of each kind plus a bounded site-count bonus), and publish a marginal-value readout in `securityStatusView` so an agent can see when another control no longer pays. Keep `MAX_SECURITY_CONTROLS` as a record cap, not as a deterrence multiplier.

**Positive regression.** The second control of the same kind at a second site adds strictly less deterrence than the first; `get_security_status` reports a non-increasing marginal value that reaches zero before the floor.

**Negative regression.** One control of each published kind still reduces loss by its published coverage; the clamp remains `[0.05, 1]`; a failed perimeter asset still applies the 2×-capped exposure uplift.

---

## Resolved since prior audit

These items come from the post-remediation notes embedded in the prompt and from `prompt_results/entity-readiness/infra/farm-security-controls/` (**historical** leads). Each was re-derived from current source; none of the resolved items is re-reported as open.

| Prior item | Current status | Current source evidence |
|---|---|---|
| **F4 (High) — alarm cap never freed / reused ids** | **Resolved, confirmed.** Not re-reported. | `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm` lines ~334–344 prune investigated records above `MAX_SECURITY_ALARMS` before appending; line ~352 uses `nextSequenceAfter('ALARM', alarms, security?.alarmSequence)` and persists `alarmSequence`. `assertSecurityState` bounds 12 alarms and unique ids. **source-verified.** |
| **F3 — uncovered theft loss dropped from NAV** | **Not reproduced, confirmed.** | `src/farmbench/engine/finance/transfers-night.ts#theftNight` lines ~245–253 call `postUncoveredObligation`; `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` lines ~359–376 debit `losses` and credit `accounts_payable` behind `uncoveredObligationOnceKey`; `src/farmbench/engine/scoring.ts#outstandingObligationsCents` line ~1559 reads `accounts_payable` into NAV obligations. **source-verified.** |
| **FS-1 (High) — alarm investigation has no deterrence effect** | **Still open, confirmed at current owner** `farm-security.ts#investigateSecurityAlarm` / `#theftDeterrenceFactor`. | See FS-1 above. |
| **FS-2 (High) — no payback within 365 days** | **Still open, confirmed at current owners** `farm-security.ts#SECURITY_CONTROLS`, `events.json#theft`, `transfers-night.ts#theftNight`. | See FS-2 above. |
| **FS-4 (Medium) — `theftNight` omits `siteId`** | **Still open, confirmed at current owner** `transfers-night.ts#theftNight` line ~211. | See FS-4 above. |
| Prior entity finding SEC-STACK-FLOOR (Medium) | Rechecked and re-ranked **Low** under this persona (economically moot at 2,500c theft magnitude). | See SEC-STACK-FLOOR above. |
| Prior entity finding SEC-NO-ENTITY-MARGIN (Medium) | Upgraded to **High FS-2** with explicit source-derived impossibility arithmetic; still no runtime margin probe. | See FS-2 above. |

Back to the [index](README.md).
