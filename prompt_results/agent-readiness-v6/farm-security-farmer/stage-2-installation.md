# Stage 2 - Installation

Goal: trace `install_security_control` with `siteId` and `controlId` for
lighting, alarm, lock and gps_tracker; verify site validation, cash cost,
caps, unique IDs, condition, persistence, and whether powered controls need
power at install or only at deterrence calculation.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | One entry, phase `M/A/E`, operations (`registry/farm-security.ts:19-62`) |
| Reachable | Pass | Valid site; powered controls need power |
| Executed | Pass | `installSecurityControl` (`farm-security.ts:196-264`) |
| Effective | Partial | Control works for 365 days, then contributes nothing and cannot be reinstalled |
| Observable/recoverable | Pass | `UNKNOWN_PRODUCT`, `UNKNOWN_SITE`, `PRECONDITION_FAILED` (power), `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` |
| Settled/durable | Pass | Persisted with condition 100 |
| Repeatable/economical | Partial | No maintenance/renewal |

## Trace

- Tool/schema: `install_security_control`, `siteId`/`site_id`,
  `controlId`/`control_id` (`registry/farm-security.ts:29-40`).
- Handler: `installSecurityControl` (`farm-security.ts:196`).
- Site validation: `yard`, a structure, field or land parcel
  (`:113-121`).
- Power: powered controls require `powerAvailable(state)` at install
  (`:207-209`) and again in deterrence (`:490`).
- Duplicate: same site + control is rejected forever (`:210-213`).
- Cap: `MAX_SECURITY_CONTROLS = 12` (`:57`, `:214-216`).
- Cost: posted to `repairs`/`cash` (`:175-193`, `:229-234`).
- Persistence: `persistenceDays: 365` (`:22-51`); after that the control is
  skipped in `theftDeterrenceFactor` (`:482-488`).
- Source symbols: `#SECURITY_CONTROLS`, `#installSecurityControl`,
  `#isValidSecuritySite`.
- Evidence class: source-verified.

## Notes

- Because the duplicate guard is permanent and there is no removal or repair
  action, an expired control is dead weight that also occupies a cap slot.
  That is finding S2.
