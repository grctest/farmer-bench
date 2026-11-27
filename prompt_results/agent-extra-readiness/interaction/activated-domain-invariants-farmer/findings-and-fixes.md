# Findings and fixes — activated-domain invariants farmer

Severity: HIGH = domain-conditional contract not met; MEDIUM = coverage exists but is mislabelled/mis-advertised; LOW = doc/clarity.

## HIGH-1 — `runNightAutomations` has no domain-conditional coverage

`src/farmbench/engine/automation.ts#runNightAutomations:374-640` branches on `state.automation.rules` kinds and bound assets, never on `activeDomains`. Live caller: `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1856-1863` on Night ticks. Activating livestock, apiary/bees, machinery, storage, manure or aquaculture adds no standing night effect to this function; those domains are only touched by other TickSystems (`systems.ts#createStandardSystems:192-198`). No observation slice attributes night effects to a domain.

**Fix**: add a domain→night-effect registry (e.g. `DOMAIN_NIGHT_EFFECTS` in `automation.ts`) so enabled domains register a default effect, or expose `Observation.nightEffects: Record<string, string[]>` built from a static map of tick-system names to domains, allowing the agent to verify coverage per domain.

## MEDIUM-1 — `bees` has no capability row or named validator

`active-domains.ts#activeDomains:17` activates `bees`, but `domainCapabilityMap:49-107` has no `bees` row and `state/invariants.ts#assertStateInvariants` has no `assertBeesState`. Runtime probe: `B-001` created, `activeDomains` contained `bees`, capability map did not.

**Fix**: add a `bees` capability entry (`present: Array.isArray(state.apiary)`), extract bee checks from apiary/livestock validators into `assertBeesState`, and call it from the invariant hub.

## MEDIUM-2 — Opportunity gates advertise inactive domains

`profit-opportunities.ts#opportunityAvailable`: `digester` is available when `livestock.length > 0 || fields.length > 0` (481–482) with no digester seam; `pond` is available for any field + cash (510) with no pond; `bootstrap_machine` is available whenever cash > 0 (492) even after machinery is active. `visibleProfitOpportunities` (771–795) recomputes each call but propagates these loose predicates into prompts and observations.

**Fix**: gate on proving state: `digester` → `extendedSystems.diversified?.digesters.length > 0`; `pond` → `extendedSystems.aquaculture?.ponds.length > 0`; `bootstrap_machine` → `machinery.machines.length === 0`.

## MEDIUM-3 — Opportunity cap mismatch

`observe.ts#MAX_OBSERVED_OPPORTUNITIES = 8` (line 58) and runtime probe returned 8 opportunities, while `lat.md/tools.md#Observations` says "up to four". Persona-critical reservation (608–625) can crowd out domain levers.

**Fix**: set the constant to 4 or update the doc; keep `PERSONA_CRITICAL_OPPORTUNITY_SLOTS` separate so critical levers still survive the cap.

## LOW-1 — Aquaculture validator is inline

Pond validation lives inside `invariants-extra.ts#assertExpansionState:194-228` rather than a named `assertAquacultureState`, so a failure names "expansion state" rather than the aquaculture domain.

**Fix**: extract to `assertAquacultureState` and call from the hub. (This prompt forbids modifying `lat.md/`; source fixes are listed for the owning team.)

## Non-findings (verified working)

- `assertStateInvariants` has live callers on run creation/restore/validated tick and covers all eight domains — source-verified.
- `visibleProfitOpportunities` is recomputed per call, validates advertised tools, and has a live prompt caller (`providers/prompt.ts:285`) — source-verified.
- No active domain is completely devoid of validator, opportunity and some night/tick effect — source-verified via the stage 6 matrix.
