# Findings and fixes — farm-security farmer (79)

Ranked per prompt §6. All claims **source-verified**; runtime NOT re-probed.

## High
### F-SEC-1 — Patrol benefit dead in theftNight; controls/cameras site-blind (prompt F1, still open, mechanism updated)
- Evidence: `transfers-night.ts:179` calls `theftDeterrenceFactor(next)` (no site); `farm-security.ts:498-500` gives patrol credit only with explicit siteId; controls loop `:476-492` and camera base `:473` have no site filter. Prompt said "patrol at A protects B" — in current source patrol protects **neither** site in settlement, while controls protect **all** sites.
- Fix: in `theftNight` pass a site derived from the event/`affectedSystems` if available; otherwise credit the freshest patrol stamp farm-wide in the no-site branch (`farm-security.ts#theftDeterrenceFactor`: replace `siteId===undefined ? false` with latest-stamp check over `patrols` values + `lastPatrol*`), and scope the controls loop to `control.siteId===siteId` when a site is given (cameras remain farm-wide only if a camera site binding exists — otherwise document farm-wide).
- Regression (+): patrol yard on day d, theft that night ⇒ loss = severity×factor_with_0.9 exactly; status-without-site factor equals theftNight factor.
- Regression (−): control only at site A, theft attributed to site B ⇒ B's loss excludes A's coverage; patrol at A only ⇒ B uncredited.

### F-SEC-2 — Deterrence economics cannot break even in 365 days (separate from technical verdict)
- Evidence: stage 7 arithmetic (max saving 23,750c/yr vs cheapest control 45,000c; weekly patrol 62,400c/yr).
- Fix (product decision, exact locations): either raise theft frequency/severity in catalog events (`events.ts` theft definition consumption `:766-793`) or cut control prices in `SECURITY_CONTROLS` (`farm-security.ts:22-51`) so the cheapest tier < max annual saving; document expected payback in tool description (`registry/farm-security.ts:27` already says "priced against expected theft loss" — currently false).
- Regression (+): calculus test — cheapest control cost < (maxSeverity×(1−floor)) for the published theft probability.
- Regression (−): guard — pricing change must not make factor<0.05 reachable (clamp test at `farm-security.ts:502`).

## Medium
### F-SEC-3 — Control condition never decays (dead term in factor)
- Evidence: `conditionPct:100` at install (`:227`); grep shows no other writer. Factor term `coverage*condition/100` is permanently full until 365-day expiry.
- Fix: add Night wear in the finance/automation pass (e.g. `structuresWearNight` sibling) decrementing/refreshing `conditionPct` with a published rate, or remove the condition term from `theftDeterrenceFactor` and status view.
- Regression (+): after N nights condition drops at published rate and factor rises accordingly. (−): condition never negative/NaN invariants (`invariants-extra.ts:1693-1694`).

### F-SEC-4 — No hand-written schema / required args for the five security tools
- Evidence: `registry/farm-security.ts:18-139` declares no `inputSchema`; names absent from `REQUIRED_TOOL_ARGS` (`registry.ts:280-388`). Generated fallback (`registry.ts:599-636`) + broad validation (`:240-259`) admit `{}`; handler then returns domain codes.
- Fix: add closed `inputSchema` per entry (siteId/site_id, controlId/control_id enum, alarmId/alarm_id) or add entries to `REQUIRED_TOOL_ARGS` mirroring leases (`registry.ts:321-324` pattern).
- Regression (+): valid aliased call passes validation. (−): `{}` and unknown control rejected at boundary with named path, handler not reached.

## Low
### F-SEC-5 — Patrol/investigation described as labour but posted to `repairs`, no labour capacity consumed
- Evidence: `paySecurity` (`farm-security.ts:175-193`), descriptions (`registry/farm-security.ts:71,109`).
- Fix: post to a labour account or reword descriptions to "cash cost".
- Regression (+/−): ledger account assertion for patrol posting.

### F-SEC-6 — Status readout inconsistency without siteId
- Evidence: `patrolDaysRemaining` farm-wide (`:547-548`) vs factor patrol-exclusive (`:498-500,543`).
- Fix: resolve with F-SEC-1 (single patrol basis for both fields).
- Regression: status factor == factor used by theftNight for same state.

## Resolved in current source — do not re-report
- Prompt F4 alarm cap: prune + `nextSequenceAfter('ALARM',…)` (`farm-security.ts:323-344`). ✔ source-verified.
- Prompt F3 cash-capped theft with no receivable: uncovered remainder now payable via `postUncoveredObligation` (`transfers-night.ts:209-218`). ✔ source-verified (prompt note stale).

## Verdict recap
Technical: Partially functional. Economic: Not viable within 365 days (F-SEC-2 arithmetic). Runtime success: not probed — no live claim.
