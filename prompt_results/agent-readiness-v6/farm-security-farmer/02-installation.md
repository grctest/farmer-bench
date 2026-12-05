# Stage 2 — Installation (79)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | `install_security_control` M/A/E operations (`farm-security.ts:20-62` registry file); aliases `siteId/site_id`, `controlId/control_id` via `stringArgAny` (`:30-31`). No hand-written `inputSchema`; generated fallback schema (`registry.ts:599-636`); absent from `REQUIRED_TOOL_ARGS` (`registry.ts:307-324` covers leases, not security) so an empty call passes boundary validation and fails in-handler |
| Registration | exactly one entry, order 96.1 |
| Availability | `availableToolsForState`: no prerequisite — visible whenever phase M/A/E |
| Handler | `installSecurityControl(state, siteId, controlId, clock)` (`engine/farm-security.ts:196-264`) |
| Mutation | validates profile → site (`isValidSecuritySite:113-121`: `yard`, any structure/field/parcel id) → **power gate at install**: powered controls refuse without `powerAvailable` (`:207-209`, mapped to `PRECONDITION_FAILED`+`enablingTool: refuel_generator` at registry `:46-57`) → duplicate site+control `DUPLICATE_CONTROL` (`:211-213`) → cap 12 (`:214-216`) → cash (`:217-219`) → `paySecurity` posts repairs-debit/cash-credit (`:175-193`) → record condition 100, id via `uniqueNoticeId` (`:220-228`) |
| Night caller | none needed; `theftDeterrenceFactor` reads persisted controls each theft night |
| State/invariants | `extendedSystems.security.controls`; `assertSecurityState` caps/unique/validates (`state/invariants-extra.ts:1675-1712`) |
| Observation | `securityControlView` coverage/power/daysRemaining (`farm-security.ts:430-464`); POWER_UNAVAILABLE recovery named |
| Ledger/NAV | cash down by profile cost (lock 45,000c … alarm 260,000c, `:22-51`); no NAV asset bucket for controls (capital expensed to `repairs`) — stage 7 |
| File:symbol | `engine/farm-security.ts#installSecurityControl`, `#SECURITY_CONTROLS`, `#powerAvailable` (`power-system.ts:215-224`) |
| Verdict | Functional. Rejections return original state unchanged (registry `:43-59`) — non-destructive. Powered-install gate answers prompt question: power required at install **and** re-checked at factor time (`:490`). |

Trace: registry → generated schema (closed, broad typed keys `registry.ts:240-259`) → `normalizeToolArgKeys`/`validateToolArgs` → `invokeTool` → handler above → `postLedgerEntry` → invariants next tick.
