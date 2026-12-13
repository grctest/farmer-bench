# Storm-outage automation farmer - audit index

Lens: storm-driven grid outages - keeping critical systems running while standing automation rules stop safely during a storm, over a 365-day season.

Prompt: `prompts/environmental-prompts/44-storm-outage-automation-farmer.md`
Target: `prompt_results/agent-environmental-readiness-v2/storm-outage-automation-farmer/`

## Overall verdict

**Mostly works: the outage loop is real, the season economics are not.** A storm or campaign really puts the grid down, `powerAvailable` really gates automation, a usable generator really carries load while fuel is burned and posted to the ledger, fuel exhaustion is noticed, and the outage really expires. What is weak: the scored power signal is a terminal snapshot rather than a season integral, generator burn ignores the load carried, campaign outage steps ignore their declared duration, the `power_outage` playbook's "start generator" action changes no power state, and most physical systems never consult power at all.

## Severity counts

Critical 0 - High 1 - Medium 5 - Low 3 (9 findings, see [findings-and-fixes.md](findings-and-fixes.md)).

## Evidence classes

- **source-verified**: read directly in `src/` or a committed artifact; exact file/symbol cited.
- **not re-probed**: no app run, dispatcher probe, test suite or model provider was used in this audit. A fixed-seed runtime probe would use seed 1, the current single ruleset, the standard opening and 365 days.

## Index

- [01-orientation.md](01-orientation.md) - stage 1: grid state, fuel, automation rules visible?
- [02-outage-report.md](02-outage-report.md) - stage 2: reporting an outage, bounds and modelling.
- [03-fuel-burn.md](03-fuel-burn.md) - stage 3: nightly burn and actually keeping power on.
- [04-automation-skip.md](04-automation-skip.md) - stage 4: standing rules skipping safely.
- [05-compound-disaster.md](05-compound-disaster.md) - stage 5: campaign outage steps and playbooks.
- [06-recovery.md](06-recovery.md) - stage 6: restore and resume with fuel accounted.
- [07-profit.md](07-profit.md) - stage 7: does a fixed-seed year reward continuity?
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings and exact fixes.
- [verification.md](verification.md) - method, what passed, what was not re-probed.

## Resolved since the matching audit (re-verified in source)

- The campaign power-outage step reaches the grid: campaign steps map to `power_outage` (`src/farmbench/engine/events.ts:899-916`, `CAMPAIGN_STEP_EVENT_IDS` at `:740-751`), which is in `GRID_OUTAGE_EVENT_IDS` (`:426-430`) and calls `reportGridOutage` (`:1145-1156`).
- Bounded outages and nightly fuel burn remain live: `MAX_OUTAGE_DAYS` 30 (`src/farmbench/engine/power-system.ts:115`), `advancePowerNight` (`:363-446`), fuel ledger posting (`:395-410`).
- Generator registration constants are published: `GENERATOR_REGISTRATION_KW` 20 / `GENERATOR_REGISTRATION_FUEL_L` 100 (`src/farmbench/engine/power-system.ts:102-103`).
- Automation asset sale clears the transfer-switch power record: `sellAutomationAsset` (`src/farmbench/engine/automation-assets.ts:573-640`).

## Still open

- [SOA-01] The persona profit lens is a power-availability proxy plus a static electricity lot; no 365-day outage-continuity comparison exists.
- [SOA-02] The scored power signal is a terminal one-day snapshot, not a season integral.
- [SOA-03] Generator fuel burn ignores the load actually carried.
