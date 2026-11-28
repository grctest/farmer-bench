# Stage 5 — Automation coverage

**Status: BROKEN.** Standing night automations do not branch on active domains.
*Evidence: source-verified.*

`src/farmbench/engine/automation.ts#runNightAutomations` (376+) branches on
`state.automation.rules` kinds and bound assets; grep for `activeDomains` /
`hasDomain` in that file returns only the definition line. Live caller:
`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1857-1863` on Night ticks.
Activating livestock, apiary/bees, machinery, storage, manure or aquaculture adds no
standing night effect *in this function* — those domains are touched only by their own
TickSystems (`systems.ts#createStandardSystems`). `lat.md/scheduler.md#Standing night
automations` describes rule-driven effects, not domain activation. (committed-artifact + source-verified.)

**Fix:** add a `DOMAIN_NIGHT_EFFECTS` registry in `automation.ts` so enabled domains
register a default effect, or expose `Observation.nightEffects` built from a static
tick-system→domain map so the agent can verify coverage per domain.
