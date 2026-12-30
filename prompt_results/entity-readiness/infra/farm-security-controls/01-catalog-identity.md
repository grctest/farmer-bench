# 1 — Catalog identity

**Stage verdict: Fully functional (source-verified).**

`SECURITY_CONTROLS` is the single priced control catalog; it publishes cost, coverage, power need, persistence and a retained-record cap, a caller-declared control is rejected, and the catalog is echoed to the observation.

## Evidence matrix

| Gate | Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| One control catalog | — | `isSecurityControlId` | none (read) | none | `observation.securityControls` | none | `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS` | source-verified |
| Closed control vocabulary | `install_security_control` | `isSecurityControlId(controlId)` in `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` | none on refusal | none | — | none | `src/farmbench/engine/farm-security.ts#isSecurityControlId` | source-verified |
| Published price / power / persistence | — | `SECURITY_CONTROLS[key]` | none | none | `src/farmbench/engine/observe.ts#securityControls` projection | none | `SECURITY_CONTROLS.lighting` / `.alarm` / `.lock` / `.gps_tracker` | source-verified |
| Record caps | — | `installSecurityControl` / `raiseSecurityAlarm` | record-list bound | none | `securityStatusView.controls` / `.alarms` | none | `MAX_SECURITY_CONTROLS = 12`, `MAX_SECURITY_ALARMS = 12` | source-verified |
| Retention invariant | — | `assertSecurityState` | validates | Night invariant sweep | — | none | `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState` | source-verified |

## Published catalog (source-verified)

| id | label | costCents | coverage | powerRequired | persistenceDays |
|---|---|---|---|---|---|
| `lighting` | Yard and entrance lighting | 180,000 | 0.20 | true | 365 |
| `alarm` | Perimeter alarm | 260,000 | 0.28 | true | 365 |
| `lock` | Improved locks and latches | 45,000 | 0.12 | false | 365 |
| `gps_tracker` | Machine GPS tracker | 120,000 | 0.22 | false | 365 |

There is exactly one control authority: `SECURITY_CONTROLS` is the only definition in `src/` (no catalog data file, no second table). `observe.ts` builds `securityControls` from `Object.entries(SECURITY_CONTROLS)`, so the agent-visible catalog cannot drift from the priced engine table.

## Caller-declared control rejection

- `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` calls `isSecurityControlId(controlId)` before any engine call and returns `UNKNOWN_PRODUCT` with `{ controlId }` in `data`.
- `isSecurityControlId` is an `Object.hasOwn(SECURITY_CONTROLS, value)` check, so prototype keys (for example `toString`) cannot be accepted as a control.
- `installSecurityControl` repeats the profile guard (`profile === undefined → UNKNOWN_PRODUCT`), so the guard holds even if a caller bypasses the registry wrapper.

## Findings

- None at this stage. The catalog satisfies **Exposed**.

## Regression scenarios

- **Positive:** `install_security_control` with `controlId: "dragon"` and a valid `siteId` returns `UNKNOWN_PRODUCT`; `observation.securityControls` lists the four published ids with the prices above.
- **Negative:** `install_security_control` with `controlId: "lighting"` at `siteId: "yard"` reaches `installSecurityControl` and is not rejected at the catalog gate.
