# Stage 2 — Installation

**Stage verdict: Fully functional (source-verified).** All four published controls can be bought at validated sites, with real site validation, cash cost, per-site duplicate detection, a 12-record cap, unique ids, persisted condition 100 and a fresh `repairs`/`cash` ledger posting. Powered controls are gated on `powerAvailable` both at install and again at deterrence calculation. Every rejection path returns the original state.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exactly one registry entry per install action; operations domain, `M/A/E`, both id aliases | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` (order 96.1); `input-schema-fallbacks.json#install_security_control` admitted keys include `siteId`/`site_id`, `controlId`/`control_id` | source-verified | pass |
| Four controls with published cost, coverage, power flag, 365-day persistence | `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS` (lighting 180,000c/0.2/powered; alarm 260,000c/0.28/powered; lock 45,000c/0.12; gps_tracker 120,000c/0.22) | source-verified | pass |
| Real site validation | `#isValidSecuritySite` — `yard`, a structure id, a field id or a parcel id | source-verified | pass |
| Cash cost, duplicate and cap guards; non-destructive rejection | `#installSecurityControl` lines ~215–230: `UNKNOWN_PRODUCT`, `UNKNOWN_SITE`, `POWER_UNAVAILABLE`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, each returns `{state, code}` unchanged | source-verified | pass |
| Unique id and paid posting | `#installSecurityControl` line ~231 `uniqueNoticeId('SEC-<site>-<control>', controls)`; `#paySecurity` debits `repairs`, credits `cash`, recomputes `finance.cashCents` via `accountBalanceCents` | source-verified | pass |
| Power required at install *and* at deterrence | `#installSecurityControl` line ~218 and `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` line ~502 | source-verified | pass |
| Condition and persistence persist; caps and ids validated | `SecurityControlRecord` (`conditionPct:100`, installed year/day); `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState` | source-verified | pass |
| Control condition decays / needs service over the season | No writer to `security.controls[].conditionPct` outside install; read by `#theftDeterrenceFactor` and `src/farmbench/engine/scheduler/capacity.ts#nightLightsForState` | source-verified | **fail — SEC-CONDITION-INERT** |

## Complete trace

- **Public tool / action and exact schema.** `install_security_control`, domain `operations`, action `install_security_control`, phase `M/A/E`. Handler reads `siteId`/`site_id` and `controlId`/`control_id`; the static provider schema exposes `action, control_id, site, site_id, site_kind, verb, dry_run` plus shared keys. **source-verified.**
- **Registration and availability predicate.** One entry at order 96.1 in `farmSecurityToolEntries`, spread once into `TOOL_REGISTRY`; `TOOL_BY_NAME` throws on duplicates; provider-visible (no placeholder flag); no state/domain prerequisite; phase `M/A/E` so it is callable in morning, afternoon and evening but not at Night. **source-verified.**
- **Handler.** `src/farmbench/tools/registry/farm-security.ts#invoke` (lines ~28–60) rejects an unknown control id before the engine call, maps engine `POWER_UNAVAILABLE` to `PRECONDITION_FAILED` with `reason` and `enablingTool: 'refuel_generator'`, and otherwise forwards the engine `SecurityResult`. `PRECONDITION_FAILED`, `UNKNOWN_PRODUCT`, `UNKNOWN_SITE`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` are all registered in `src/farmbench/tools/tool-codes.ts`. **source-verified.**
- **Engine mutation.** `src/farmbench/engine/farm-security.ts#installSecurityControl`: validates control, site, power, per-site duplicate, cap and cash; writes a `SecurityControlRecord`; posts `repairs` debit / `cash` credit through `#paySecurity` and recomputes `finance.cashCents`. **source-verified.**
- **Scheduler / Night caller.** No scheduler caller installs controls; `theftNight` (stage 6) reads them. `nightLightsForState` (`scheduler/capacity.ts`) also reads an installed `lighting` control to allow night field work — a second live consumer of `conditionPct`, **source-verified.**
- **Persisted state and invariants.** `state.extendedSystems.security.controls` (bounded 12); `assertSecurityState` enforces cap, uniqueness, control-id membership, `conditionPct` 0..100 and day bounds. **source-verified.**
- **Observation / alert.** `securityStatusView` projects cost-independent `coverage`, `powerRequired`, `powered`, `persistenceDays`, `daysRemaining` and `conditionPct`. A powered control whose power lapses still appears but `powered: false`. **source-verified.**
- **Ledger / NAV settlement.** Capital is expensed to `repairs` (not `equipment`); cash falls by the posted cost and NAV sees the lower cash once. No receivable or duplicate asset is created. **source-verified.**
- **Exact source symbols.** `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `#MAX_SECURITY_CONTROLS`, `#isValidSecuritySite`, `#installSecurityControl`, `#paySecurity`; `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`; `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`.

## Notes

- No runtime probe was performed; the install path is source-wired but its dispatcher success is **not re-probed**.
- `SEC-CONDITION-INERT` is recorded as a Low finding: the condition dimension is read by two live consumers but has no Night writer, so a control never degrades within a season.
