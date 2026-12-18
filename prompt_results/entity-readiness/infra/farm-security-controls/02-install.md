# Stage 2 — Install

**Stage verdict: Fully functional**

Gate: *Reachable + Executed + Observable/recoverable* — cash, power and documented prerequisites make each control installable; one unique control is written and one cost posts; duplicates reject specifically.

## What the design says

`lat.md/land-water.md#Farm security`: `installSecurityControl` buys one control at a farm site; powered controls require available power; `MAX_SECURITY_CONTROLS` caps retained records. `lat.md/invariants#Foundation and extra`: `assertSecurityState` validates bounded control records.

## Complete trace

| Element | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Public tool | `install_security_control` (order 96.1, `M/A/E`), args `siteId`/`site_id`, `controlId`/`control_id`; `POWER_UNAVAILABLE` is mapped to `PRECONDITION_FAILED` with `enablingTool: refuel_generator`. | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` | source-verified |
| Handler | Reads both arg spellings, validates `isSecurityControlId`, calls `installSecurityControl(state, siteId, controlId, state.clock)`. | `src/farmbench/tools/registry/farm-security.ts` (`invoke`) | source-verified |
| Engine mutation | `installSecurityControl`: gates product, site (`isValidSecuritySite`: `yard` / structure / field / parcel), power, duplicate (`DUPLICATE_CONTROL`), cap (`RECORD_CAP_EXCEEDED`), funds (`INSUFFICIENT_FUNDS`); appends one `SecurityControlRecord` with unique id from `uniqueNoticeId('SEC-<site>-<control>', controls)`, `installedYearIndex/Day`, `conditionPct: 100`. | `src/farmbench/engine/farm-security.ts#installSecurityControl`, `#isValidSecuritySite`, `src/farmbench/core/ids.ts#uniqueNoticeId` | source-verified |
| Ledger effect | `paySecurity` posts one balanced pair: debit `repairs`, credit `cash` for `profile.costCents`; `finance.cashCents` is reset to `accountBalanceCents(ledger, 'cash')`. | `src/farmbench/engine/farm-security.ts#paySecurity`, `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Night caller | None — install is an instantaneous tool mutation, not a Night settlement. | — | source-verified |
| Observation | `get_security_status` (order 96.5, `phase: '*'`, `readOnly`) → `securityStatusView` publishes each control's `label`, `coverage`, `powered`, `daysRemaining`, `conditionPct`. | `src/farmbench/engine/farm-security.ts#securityStatusView`, `#securityControlView` | source-verified |
| Idempotence/gates | Duplicate same site + same control refuses before any cash move; `uniqueNoticeId` suffixes on collision; dispatch idempotency key binds tool name/args/phase/round so a reused `callId` cannot replay. | `src/farmbench/engine/farm-security.ts#installSecurityControl`, `lat.md/tools#Dispatcher sessions` | source-verified |
| Invariants | Caps, unique ids, `isSecurityControlId`, site non-empty, `conditionPct` 0..100, `installedDay` 1..365. | `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState` | source-verified |
| Power prerequisite | `powerAvailable` returns `true` when the power seam is absent or grid is up; during an outage a generator must carry the installed load. | `src/farmbench/engine/power-system.ts#powerAvailable` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| One cost per install, no double charge | `paySecurity` single post + `DUPLICATE_CONTROL` guard before post | source-verified | Pass |
| Unique control id | `uniqueNoticeId` against existing `controls` | source-verified | Pass |
| Duplicate install rejects specifically | `DUPLICATE_CONTROL` (tool returns it unchanged, status `rejected` via `toolStatusForCode`) | source-verified | Pass |
| All four controls reachable | No scale gate; only cash + power + site; `powerAvailable` open at default opening (no power seam) | source-verified | Pass |
| Cap bound | `MAX_SECURITY_CONTROLS` = 12 enforced in engine and invariant | source-verified | Pass |
| F-S1 (prior finding) resolved | `DUPLICATE_CONTROL` branch at `installSecurityControl` | source-verified + historical | Resolved |

## Notes

- Installing the same control *type* at a different site is intentionally allowed (the duplicate key is `siteId + controlId`), matching the "one control at a farm site" design. This is not a duplicate-install defect.
- Powered controls (lighting, alarm) are refused while the grid is down with no capable generator; this is a documented prerequisite, not a reachability defect. `get_security_status` is phase `'*'`, so an agent can always confirm the powered flag before buying.

Back to the [index](README.md).
