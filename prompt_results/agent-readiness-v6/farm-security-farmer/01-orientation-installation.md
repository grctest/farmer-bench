# Stages 1-2 - Orientation and installation

Source-only: no seed, no probe; runtime behaviour **not re-probed**. Claims **source-verified**.

## Stage 1 - Orientation

Tools: `get_security_status` (operations, `*`, readOnly, order 96.5), `get_observation`, `get_automation_status`, `get_power_status`.

| Needed before a theft night | Source | Visible? |
| --- | --- | --- |
| Installed controls | `securityStatusView.controls` -> `securityControlView` (coverage, powerRequired, powered, persistenceDays, daysRemaining, conditionPct) | Yes |
| Open alarms | `securityStatusView.alarms`, `openAlarms` (from `securityAlerts`), high-severity alerts with `enablingTool: investigate_security_alarm` | Yes |
| Patrol recency | `patrolDaysRemaining` (7-day clock), `siteId` narrows it | Yes |
| Deterrence | `theftDeterrenceFactor` | Yes |
| Exposure | `theftExposureFactor`, `failedPerimeterAssetIds` | Yes |
| Power needs | `powered` per control and top-level `powered` from `powerAvailable` | Yes |
| Coverage gaps | Not published explicitly: no "uncovered sites" list; only failed perimeter assets alert | **Partial** |
| Next enabling tools | Alarm alerts name `investigate_security_alarm`; failed assets name `repair_infrastructure_asset`; install refusals map power to `refuel_generator` | Yes |

Stage 1 verdict: **fully functional** for the published payload; coverage-gap disclosure is partial (no per-site coverage deficit readout).

## Stage 2 - Installation

Tool: `install_security_control` (operations, `M/A/E`, order 96.1) -> `src/farmbench/engine/farm-security.ts#installSecurityControl`.

| Check | Source-verified behaviour |
| --- | --- |
| Schema | Generated schema has `siteId`/`site_id`, `controlId`/`control_id`. |
| Control ids | `isSecurityControlId` at the tool; engine returns `UNKNOWN_PRODUCT` for an unknown id (tool also checks). |
| Site validation | `isValidSecuritySite`: non-empty; `yard`; or an existing structure, field or parcel id. |
| Cash | `INSUFFICIENT_FUNDS` below the published cost; `paySecurity` posts `repairs` debit / `cash` credit and re-derives `finance.cashCents`. |
| Caps | `MAX_SECURITY_CONTROLS` 12 -> `RECORD_CAP_EXCEEDED`. |
| Duplicates | Same site + control -> `DUPLICATE_CONTROL`. |
| Unique ids | `uniqueNoticeId('SEC-<site>-<control>', controls)`. |
| Condition/persistence | Starts at 100; deterrence honours it for `persistenceDays` 365, then ignores it (record retained). |
| Power | Powered controls (`lighting`, `alarm`) require `powerAvailable` **at install** (`POWER_UNAVAILABLE` -> `PRECONDITION_FAILED` with `enablingTool: refuel_generator`), and again at each deterrence calculation. Non-powered controls (`lock`, `gps_tracker`) never need power. |
| Non-destructive rejection | Every failure returns the original state. |
| Persistence | `extendedSystems.security.controls` persisted; validated by `assertSecurityState`. |

Stage 2 verdict: **fully functional** with one durability caveat (FS-5): an expired control is never removed, so the 12-record cap can be permanently consumed with no removal tool.
