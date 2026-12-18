# Findings and fixes — farm security controls (infrastructure asset entity)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired positive and negative regression scenario. Counts: Critical 0, High 2, Medium 1, Low 2.

| ID | Severity | Status | Title |
|---|---|---|---|
| SEC-ECON-INFEASIBLE | High | Open (escalated from prior Medium `SEC-NO-ENTITY-MARGIN`) | No control or camera can pay back from the published theft event |
| SEC-STACK-FLOOR | High | Open (escalated from prior Medium) | Distinct controls stack multiplicatively to the 0.05 floor |
| SEC-ALARM-NO-LOSS-PATH | Medium | Open | Alarms change standing, never realised theft loss |
| SEC-SITE-READOUT-UNREACHABLE | Low | Open | Site-narrowed deterrence readout is dropped by the read-tool schema |
| SEC-THEFT-EXPOSURE-CATALOG-DEAD | Low | Open | Published `event_theft_exposure_cents` reference has no settlement consumer |

## Resolved since prior audit

Source re-derived from today's `src/`; dated prior-report statements are historical leads only.

| Prior lead | Current status | Evidence |
|---|---|---|
| **F-S1 — duplicate install** | **Resolved** | `src/farmbench/engine/farm-security.ts#installSecurityControl` rejects `siteId + controlId` duplicates with `DUPLICATE_CONTROL` before any cash post; `assertSecurityState` also enforces unique control ids. |
| `SEC-STACK-FLOOR` (prior Medium) | **Still open, escalated to High** | Prompt's post-remediation note calls it the remaining high-priority caveat; current `theftDeterrenceFactor` still multiplies every control with no diminishing returns and clamps at 0.05. Arithmetic in `04-deterrence.md`. |
| `SEC-NO-ENTITY-MARGIN` (prior Medium, "not established") | **Superseded and escalated** | The prior "not established" is now a source-verified impossibility: 2,500c low-severity theft at 5% probability vs 45,000c+ control prices. Replaced by `SEC-ECON-INFEASIBLE` (High). |
| Prior stage verdicts (1/2/3/5 fully functional, 4 partial) | **Re-affirmed** | Re-derived from current source; only the deterrence caveat and the added economic/alarm/catalog findings change. |
| `COLD_STORE_FLOOD_PROTECTION_FACTOR` / `fieldInfrastructureServiceFactor` (new post-remediation authorities) | **Not a security authority** | Current asset/flood authorities in `infrastructure-assets.ts`/`infrastructure-service.ts`; they do not feed `theftDeterrenceFactor` or `theftNight`. Recorded to avoid mis-citation, not a finding. |

---

## SEC-ECON-INFEASIBLE — No control or camera can pay back from the published theft event

**Severity:** High
**Status:** Open (escalated from prior `SEC-NO-ENTITY-MARGIN`)

**Claim.** Controls, patrols and alarms are priced far above any theft loss the published event can produce, so the entity cannot be economical in a 365-day run regardless of agent behaviour. Theft is `low` severity (2,500c) at `annual_probability 0.05`; expected gross loss is 125c/year (≤312.5c at stress difficulty). The cheapest control is 45,000c; a camera is 400,000c + 30,000c/year. Even full suppression is worth at most 125–312.5c/year, so no purchase breaks even.

**Evidence (source-verified + committed-artifact).** `src/farmbench/catalog/data/events/events.json:68-75` (probability/severity), `src/farmbench/engine/events.ts:784-801,849` (single seeded theft day, severity from catalog), `src/farmbench/engine/finance/transfers-night.ts#theftNight:204-212` (severity bands × deterrence factor), `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `#PATROL_COST_CENTS`, `#INVESTIGATION_COST_CENTS`, `src/farmbench/engine/automation-profiles.ts#security_camera` (capital 400,000c, maintenance 30,000c). No runtime probe; arithmetic on published constants only.

**Exact fix.** Rebalance the loss side or the price side in one authority:
- `src/farmbench/catalog/data/events/events.json` — raise the `theft` event `annual_probability` and/or change its `severity` to a band whose expected loss exceeds a control price, **or**
- `src/farmbench/engine/finance/transfers-night.ts#theftNight:204-212` — consume the published reference exposure (see `SEC-THEFT-EXPOSURE-CATALOG-DEAD`) instead of the severity band alone, **or**
- `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS` — re-price controls so the cheapest is below the expected avoided loss.
Publish the resulting payback arithmetic in `lat.md/land-water.md#Farm security` in the same change. Do not fabricate a profitable-seed claim.

**Regression scenarios.**
- Positive (fixed seed `3`, 365 days, standard opening, `realism_v1`): a paired run with controls installed before the seeded theft day has strictly higher terminal NAV than the same seed without controls, and the delta exceeds the sum of control/patrol costs; the detector asserts `profitCents` improves and a `theft` event actually posted.
- Negative: a run with no `theft` event but with controls posts only the control costs (cash and NAV lower, no fabricated saving); a run with a theft event and no controls posts the full severity loss. Both must reconcile to the ledger.

## SEC-STACK-FLOOR — Distinct controls stack multiplicatively to the 0.05 floor

**Severity:** High
**Status:** Open (escalated from prior Medium)

**Claim.** `theftDeterrenceFactor` multiplies every live control's coverage farm-wide with no diminishing returns; eight distinct controls (the 12-record cap allows this) plus a camera and fresh patrol drive the factor to the 0.05 clamp, after which further controls have zero marginal value. The published cap is a record-count cap, not an effectiveness cap.

**Evidence (source-verified).** `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:488-522` — control loop has no site filter, multiplies `1 - coverage × condition/100`, then `Math.max(0.05, Math.min(1, …))`. Coverage table `SECURITY_CONTROLS` (0.2/0.28/0.12/0.22). Arithmetic: `0.25 × (0.8×0.72×0.88×0.78)² × 0.9 = 0.03517 → 0.05`.

**Exact fix.** Change `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`: take the **maximum** effective coverage per site (or apply a published diminishing-returns fold such as `1 - Π(1 - coverage_i × k)` with a stated `k < 1`) instead of multiplying all controls, and publish the aggregated factor plus a per-control marginal readout through `securityStatusView`. Keep the `[0.05, 1]` clamp as a hard safety bound, not the normal operating point. Update `lat.md/land-water.md#Farm security` with the new fold.

**Regression scenarios.**
- Positive: install one control of each type at one site, then add duplicates at a second site; the factor decreases on the first site's distinct controls and stops changing only when the published diminishing-returns cap (not the clamp) is reached; the status readout reports each control's marginal contribution.
- Negative: one lock alone still reduces the factor by exactly its published 0.12 × condition; a control past `persistenceDays` or on failed power contributes zero; no control can push the factor below 0.05.

## SEC-ALARM-NO-LOSS-PATH — Alarms change standing, never realised theft loss

**Severity:** Medium
**Status:** Open

**Claim.** `raiseSecurityAlarm` records an alarm and `investigateSecurityAlarm` charges 800c, but neither `theftDeterrenceFactor` nor `theftNight` reads alarm state. The only consequence is neighbour standing (trespass complaint on an open alarm, +2 on investigation) via `src/farmbench/engine/community.ts#applySecurityNightComplaints`. An alarm therefore cannot reduce or redirect a theft loss.

**Evidence (source-verified).** `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm`, `#investigateSecurityAlarm`, `#theftDeterrenceFactor`; `src/farmbench/engine/community.ts#securityAlarmNightSignals`, `#applySecurityNightComplaints`; grep of `src/farmbench/**` shows no alarm reference in the theft path. `lat.md/land-water.md#Farm security` describes alarms as "paid response work", consistent with the gap.

**Exact fix.** Either (a) wire a bounded term in `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` — e.g. an investigated recent alarm at a site gives a small coverage credit, an uninvestigated one feeds `theftExposureFactor` — with a published constant and cap, and mirror it in `securityStatusView`; or (b) if alarms are intentionally response-work only, state this explicitly in `lat.md/land-water.md#Farm security` and in the `get_security_status` description so the absence of a loss path is disclosed rather than implied.

**Regression scenarios.**
- Positive: a raised alarm changes the published theft deterrence/exposure factor and, on a seeded theft night, changes the posted loss by the published bounded amount; investigating restores the prior factor.
- Negative (for option b): `get_security_status` explicitly reports `alarmLossEffect: 'none'`, and a paired with/without-alarm run posts identical theft losses while only the standing deltas differ.

## SEC-SITE-READOUT-UNREACHABLE — Site-narrowed deterrence readout is dropped by the read-tool schema

**Severity:** Low
**Status:** Open

**Claim.** `securityStatusView(state, siteId?)` and `theftDeterrenceFactor(state, siteId?)` support a per-site patrol/deterrence readout, but `get_security_status` is a read-only tool whose description never names a site. `readToolArgKeys` keeps `Id`-suffixed keys only when the base word appears in the description/name, so `siteId`/`site_id` are absent from the provider schema and from read-only dispatch validation. An agent cannot request the site-scoped factor.

**Evidence (source-verified).** `src/farmbench/tools/registry/farm-security.ts:121-136` (readOnly tool, description has no "site"); `src/farmbench/tools/registry.ts#readToolArgKeys:346-389`; `src/farmbench/tools/input-schema-fallbacks.json` has no `get_security_status` entry; `lat.md/tool-catalog.md#Provider schema surface` documents the same narrowing.

**Exact fix.** Add "site" to the `get_security_status` description in `src/farmbench/tools/registry/farm-security.ts` (e.g. "Report … at an optional farm site"), or add an explicit `inputSchema` declaring `siteId`/`site_id`; regenerate `input-schema-fallbacks.json` if the generated key table is used for dispatch validation.

**Regression scenarios.**
- Positive: calling `get_security_status` with `site_id` returns a `patrolDaysRemaining` and `theftDeterrenceFactor` matching `securityStatusView(state, siteId)` for that site, and differs from the farm-wide value when only another site was patrolled.
- Negative: calling with an unknown site id leaves the factor unchanged or returns `UNKNOWN_SITE`; omitting the argument still returns the farm-wide view (byte-identical to current behaviour).

## SEC-THEFT-EXPOSURE-CATALOG-DEAD — Published theft-reference catalog value has no settlement consumer

**Severity:** Low
**Status:** Open

**Claim.** `src/farmbench/catalog/data/realism/events.json#event_theft_exposure_cents` publishes an 80,000c "reference theft exposure before magnitude scaling", but no code in `src/` reads it. Settlement uses severity bands (2,500/10,000/25,000c) exclusively, so the catalog's stated exposure never reaches cash, NAV or observation.

**Evidence (source-verified).** grep of `src/farmbench/**` for `event_theft_exposure_cents` / `theft_exposure` finds no consumer; `src/farmbench/engine/finance/transfers-night.ts#theftNight:204-212` uses only `event.severity`.

**Exact fix.** In `src/farmbench/engine/finance/transfers-night.ts#theftNight`, derive `lossBySeverity` from the catalog realism constant (scaled by the published severity magnitude) through a single accessor, or remove/relabel the catalog row as explicitly advisory in `src/farmbench/catalog/data/realism/events.json` and `lat.md/catalog-domains#Registers and realism data` so it is not mistaken for a settlement authority.

**Regression scenarios.**
- Positive: with the catalog value wired, a seeded theft loss equals the catalog-derived exposure times the deterrence factor, and changing only the catalog value changes the posted loss and NAV by the published amount.
- Negative: with the row relabelled advisory, no run's cash or NAV changes from editing it, and observation states `basis: 'advisory-projection'` for the figure.

Back to the [index](README.md).
