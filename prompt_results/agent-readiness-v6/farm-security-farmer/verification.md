# Verification - method and limits

- Read every non-test Markdown file directly under `lat.md/` (58 files) plus root `README.md` and `CHANGELOG.md`; did not read `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` or `deferred/`.
- Traced the five security tools from `farmSecurityToolEntries` through generated schemas, `installSecurityControl`, `runSecurityPatrol`, `raiseSecurityAlarm`, `investigateSecurityAlarm`, `securityStatusView`, `securityAlerts`, `theftDeterrenceFactor`, `theftExposureFactor`.
- Followed the settlement path `src/farmbench/engine/finance/transfers-night.ts#theftNight` from `createFinanceSystem`, the event trigger in `events.ts#createEventSystem`, `CANONICAL_SYSTEM_ORDER`, `powerAvailable`, `installedSecurityCameras`, `postLedgerEntry`, `postUncoveredObligation`, `outstandingObligationsCents` and `assertSecurityState`.
- Re-derived the economic bound by source arithmetic: theft severity `low` = 2,500 cents, once a year, times deterrence (floor 0.05) vs control costs 45,000-260,000 and patrol 1,200/week.
- No `bun test`, no full check chain, no `lat check`, no app run, no dispatcher probe, no live provider. Runtime behaviour is **not re-probed**.
- No fixed seed was set because no run was executed; ruleset `realism_v1`, canonical `standard` opening and 365-day horizon are recorded for any future probe.
- No EIO or mount error was encountered.
- Evidence classes: source-verified only; prior audit ids are historical leads re-checked in source.
