# Stage 4 — Alarms

## Intended behavior

The persona raises alarms and answers every one with paid investigation work. `lat.md/land-water.md#Farm security` cites `raiseSecurityAlarm` and `investigateSecurityAlarm` as turning alarms into paid response work; `securityAlerts` publishes uninvestigated alarms as high-severity alerts that reach the observation (`src/farmbench/engine/observe.ts#buildObservation:918`).

## What works now

- `raise_security_alarm` creates a bounded record at no cost; the id embeds a seeded `uniform` draw from `context.seed` (the dispatcher's run seed, not a caller-supplied value), so the agent cannot mint arbitrary ids (`src/farmbench/engine/farm-security.ts#raiseSecurityAlarm:226-275`, `src/farmbench/tools/registry/farm-security.ts:75-83`). Probe: `ALARM-0-1-277652`, `openAlarms` became 1.
- `investigate_security_alarm` finds the record by id, rejects `UNKNOWN_ID` and `ALREADY_CONTAINED`, charges `INVESTIGATION_COST_CENTS = 800`, marks `investigated: true`, and clears the alert (`src/farmbench/engine/farm-security.ts#investigateSecurityAlarm:278-322`). Probe: cash `9,393,800` -> `9,393,000`, alert count back to 0, real ledger posting.
- Alerts are high severity and sorted ahead of lower-priority alerts in `buildObservation` (`src/farmbench/engine/observe.ts:908-944`), so investigation is discoverable from the normal observation.
- The 12-alarm cap and state invariants validate alarm records (`src/farmbench/engine/farm-security.ts#MAX_SECURITY_ALARMS:55`, `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState:1231-1239`).

## What is broken or missing now

- **Critical crash (FS-01).** The alarm id is `ALARM-${yearIndex}-${day}-${Math.floor(draw * 1_000_000)}`, where the draw is `uniform(seed, 'events', day, 'alarm:${siteId}:${yearIndex}', 0)` (`src/farmbench/engine/farm-security.ts:237-244`). Two alarms at the same site on the same day get the *same* id. Probe: two raises returned `ALARM-0-1-277652` twice; the next `end_phase` threw `TypeError: security control is invalid` from `assertSecurityState` (duplicate alarm ids) through `runTick`/`endPhase` (`src/farmbench/engine/state/invariants-extra.ts:1213-1228`). A persona that raises and investigates multiple alarms per day can break the run.
- There is no seeded or world-driven alarm trigger. The only caller of `raiseSecurityAlarm` is the tool handler (`grep` across `src/farmbench` finds no engine caller), so the agent raises its own alarms and then pays $8 to investigate them: a self-imposed cost with no information gain or loss reduction.
- No neighbour/standing effect. `src/farmbench/engine/community.ts` has no security/alarm/patrol references, and `lat.md/community-welfare.md#Community and welfare#Community standing` describes complaint-driven standing only. Despite the prompt's focus on neighbour effects of alarms and patrols, neither changes standing or complaint risk.
- Investigating does not change deterrence or subsequent theft loss; `theftDeterrenceFactor` never reads `alarms`. The "paid response work" is a real posting but an economic dead end.

Fix is in [findings-and-fixes.md](findings-and-fixes.md), FS-01 and FS-08.
