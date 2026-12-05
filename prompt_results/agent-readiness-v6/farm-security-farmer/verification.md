# Verification — farm-security farmer (79)

Method: read prompt + §1 lat list (focused files: `land-water.md` Farm security/Farm utilities, `tool-catalog.md`, `tool-plumbing.md`, `finance.md`, `finance-night.md` theft lines, `scoring.md`) + root `README.md`/`CHANGELOG.md` head; then source-first trace with grep/read only. No bash, tests, lint, typecheck, lat check, scripts or providers were run (operator HARD constraint). `lat_locate` returned no matches for the focused queries, so direct reads were used (prompt §1 fallback).

## Source-verified (grep + read)
- Registry chain: `farmSecurityToolEntries` → `TOOL_REGISTRY` (`tools/registry.ts:181`), unique-name throw (`:641-650`), `providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` (`:745-900`), generated schemas (`:584-638`), `validateToolArgs` (`runner/tool-validation.ts:106-157`), `invokeTool` idempotency (`runner/dispatcher.ts:967-1039`).
- Engine symbols exist at claimed owners: `SECURITY_CONTROLS`, `installSecurityControl`, `runSecurityPatrol`, `raiseSecurityAlarm`, `investigateSecurityAlarm`, `theftDeterrenceFactor`, `securityStatusView`, `securityAlerts` (`engine/farm-security.ts` full read); `installedSecurityCameras` (`automation-assets.ts:292-299`); `powerAvailable` (`power-system.ts:215-224`); `theftNight` (`finance/transfers-night.ts:161-221`); `postUncoveredObligation` (`finance/obligations-night.ts:288-328`); `assertSecurityState` (`state/invariants-extra.ts:1675-1712`); Night order events→finance (`systems.ts:134-220`, `finance-system.ts:187`); theft event generation (`events.ts:776-833`).
- Caller searches: `theftDeterrenceFactor` callers = transfers-night, securityStatusView, operations get_automation_status only. `conditionPct` writers: install only.
- Prompt-note reconciliation: F4 resolved ✔; F3 resolved in source (payable) — prompt still-open note stale; F1 still open with updated mechanism (patrol dead, controls site-blind).

## Committed-artifact / historical
- `README.md:3-5` reference-year unprofitability (seeds 1–3) — generic scripted driver, **not** persona profitability evidence; not used for the economic verdict (stage 7 arithmetic is).

## Runtime-probed
- None. No seed/ruleset/opening probe was run or authorized; horizon = prompt 365 days. All runtime behaviour (dispatcher success, Night sequencing in a live run) is explicitly **not claimed**.

## Not verified
- Generated fallback key lists in the minified `input-schema-fallbacks.json` (one-line file; grep/read truncated) — schema finding F-SEC-4 rests on the absent hand-written schema + absent `REQUIRED_TOOL_ARGS` entry, both source-visible.
- Catalog theft annual_probability value (catalogs not read per scope) — economic bound uses only the per-event severity cap in `theftNight`, which bounds loss regardless of probability.
