# Stage 5 — Deterrence math (79)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | n/a (engine read `theftDeterrenceFactor`, `farm-security.ts:469-503`) |
| Registration | callers: `theftNight` (`transfers-night.ts:179`, no site), `securityStatusView` (`farm-security.ts:543`, optional site), `get_automation_status` (`tools/registry/operations.ts:1008`, no site) — grep-verified, no other callers |
| Handler/engine | base 0.25 only if `installedSecurityCameras(state)>0` (serviced `conditionPct>0` + `powerAvailable`, `automation-assets.ts:292-299`), else 1 (`farm-security.ts:473`). Then **every** control farm-wide: skip expired (>persistenceDays), condition ≤0, or powered-without-power; multiply `1-coverage*condition/100` (`:476-492`). Patrol: only if explicit siteId and that site's stamp ≤7d → ×0.9 (`:498-500`); **siteId undefined ⇒ false**. Then ×`theftExposureFactor` (≤2, failed fence +0.35/gate +0.2 uplift, `:86-95`), clamp [0.05,1] (`:501-502`) |
| Night caller | theftNight (stage 6) — the only settlement caller, and it passes no site |
| State/invariants | control condition never mutated by any caller (grep: only written 100 at install `:227`) — condition term is permanently 1.0 in practice |
| Observation | status-with-site shows patrol-inclusive factor; status-without-site and automation status show patrol-exclusive factor while also showing farm-wide `patrolDaysRemaining>0` — internally inconsistent readout |
| Ledger/NAV | factor only scales theft loss |
| File:symbol | `engine/farm-security.ts#theftDeterrenceFactor`, `#theftExposureFactor`; `engine/automation-assets.ts#installedSecurityCameras`; `engine/power-system.ts#powerAvailable` |
| Verdict | **Not functional as specified** (High F-SEC-1): (a) patrol never credited in theftNight; (b) control/camera credit is site-blind. Floor/outage behaviour itself is sound: outage removes powered controls + cameras; floor 0.05. |

Smallest correct fix: see findings F-SEC-1 (pass the theft site into theftNight or credit the freshest patrol farm-wide in the no-site branch, and scope controls per site).
