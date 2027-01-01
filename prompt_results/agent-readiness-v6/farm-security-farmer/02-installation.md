# 02 — Installation

Goal: buy `lighting`, `alarm`, `lock` and `gps_tracker` at a site with real validation, cost, caps, unique ids, condition, persistence, and power gating.

**Post-remediation status (2026-12-31): Functional.** Controls wear nightly (FS-6) and expired controls are pruned (FS-7); the economic payback remains a recorded calibration gap (FS-2).

**Original stage verdict (pre-remediation, 2026-12-29): Functional (source-verified), with two non-blocking record-lifecycle defects (FS-6, FS-7).**

## Public tool / schema

| Field | Value |
|---|---|
| Tool | `install_security_control` (order 96.1, domain `operations`, phase `M/A/E`) |
| Registry entry | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` (order 96.1) |
| Provider schema (generated) | `{type:'object', additionalProperties:false, properties:{…, control_id:string, site:string, site_id:string, site_kind:string, action:string, …common keys}}` — `control_id`/`site_id` are the canonical spellings; camelCase is accepted at dispatch via `TOOL_ARG_ALIASES` |
| Dispatch validation | `validationInputSchema = validationSchemaFor('operations', true)` (broad closed alias schema); accepts `siteId`/`site_id`, `controlId`/`control_id` |
| Handler | inline `invoke` in `farm-security.ts` registry module; reads `siteId|site_id`, `controlId|control_id`; maps `UNKNOWN_PRODUCT` to code and `POWER_UNAVAILABLE` to `PRECONDITION_FAILED` with `enablingTool:'refuel_generator'` |
| Engine | `src/farmbench/engine/farm-security.ts#installSecurityControl` (line 207) |
| Profile table | `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS` (line 24) |
| Constants | `MAX_SECURITY_CONTROLS = 12` (64), persistence 365 days, `conditionPct` initial 100 |

## Validation and mutation order (all before any cash moves)

1. `controlId` must be a key of `SECURITY_CONTROLS` → `UNKNOWN_PRODUCT`.
2. `isValidSecuritySite` (`farm-security.ts:129`): non-empty, `'yard'`, a structure id, a field id, or a land parcel id → `UNKNOWN_SITE`.
3. `profile.powerRequired && !powerAvailable(state)` → `POWER_UNAVAILABLE`. **Power is checked at install time and again in deterrence** (`theftDeterrenceBreakdown` skips a `powerRequired` control when `!powerAvailable`). Installed powered controls survive an outage but stop contributing.
4. duplicate `(siteId, controlId)` → `DUPLICATE_CONTROL`.
5. `controls.length >= MAX_SECURITY_CONTROLS` → `RECORD_CAP_EXCEEDED`.
6. `state.finance.cashCents < profile.costCents` → `INSUFFICIENT_FUNDS`.
7. Allocate `id = uniqueNoticeId('SEC-<site>-<control>', controls)` (unique against existing controls).
8. `paySecurity` posts `repairs` debit / `cash` credit via `postLedgerEntry` and re-syncs `finance.cashCents` from `accountBalanceCents`.
9. Persist under `extendedSystems.security.controls`, preserving alarms/patrol/sequence fields.

Rejected calls are non-destructive: the handler returns the original `state` and a code; no ledger entry is posted.

## Persistence / effectiveness

- Persisted record: `SecurityControlRecord { id, siteId, controlId, installedYearIndex, installedDay, conditionPct }`.
- Invariant: `assertStateInvariants` → `{domain:'security', check: assertSecurityState}` (`invariants.ts:167`, `invariants-extra.ts:2149`) enforces caps, unique ids, known `controlId`, non-empty `siteId`, `conditionPct ∈ [0,100]`, `installedDay ∈ [1,365]`.
- Effect: `theftDeterrenceBreakdown` (`farm-security.ts:505`) applies each live control once as `1 - coverage * conditionPct/100`, skipping when `elapsed < 0`, `elapsed > persistenceDays`, `conditionPct <= 0`, or (for powered controls) `!powerAvailable`.
- `nightLightsForState` (`scheduler/capacity.ts:339`) gives an extra live effect: a `lighting` control with condition > 0 enables night field-work capacity.

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | pass | single registry entry; not placeholder; schema admits `site_id`/`control_id` (and dispatch admits camel aliases) |
| Reachable | pass | `M/A/E`, no availability predicate or prerequisite; start capital covers all four controls |
| Executed | pass | dispatcher validation → handler → `installSecurityControl` → state mutation + ledger posting |
| Effective | pass (for deterrence quantity) | contributes to `controlShare`; but see FS-4 (site ignored by theft path) and FS-6 (condition never degrades) |
| Observable | pass | `securityStatusView.controls` reports coverage/power/daysRemaining/condition |
| Settled/durable | pass | repairs expense + cash credit posted once; NAV cash reflects cost; survives tick/year boundary (state is plain JSON) |
| Repeatable | partial | duplicate rejected safely; but **FS-7**: expired controls are never pruned, so after 12 lifetime installs no new control can be installed |
| Economical | **fail** | see FS-2 / `07-profit-repeatability.md` |

## Defects

- **FS-6 (Low)** — no code path writes `conditionPct` after install; the wear/condition term of the deterrence formula is effectively dead (always 100).
- **FS-7 (Low)** — expired controls (`elapsed > persistenceDays`) remain in `controls` and count against `MAX_SECURITY_CONTROLS`; there is no pruning or "replace expired" path, so the cap cannot be recovered.

Evidence class: **source-verified**.
