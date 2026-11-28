# Findings and fixes — activated-domain invariants farmer (current source)

Severity: HIGH = domain-conditional contract not met; MEDIUM = coverage exists but is
mislabelled or loose; LOW = doc/clarity.

| # | Sev | Finding | Evidence |
|---|---|---|---|
| 1 | HIGH | `runNightAutomations` has no domain-conditional coverage | source-verified |
| 2 | MEDIUM | `bees` has no capability row or named validator | source-verified + runtime-probed |
| 3 | MEDIUM | Opportunity gates advertise inactive domains | source-verified + runtime-probed |
| 4 | LOW | Aquaculture validator is inline, not named | source-verified |

## HIGH-1 — Night automations are domain-blind
`automation.ts#runNightAutomations:376+` branches on `state.automation.rules` and bound
assets only; no `activeDomains` use. Live caller `scheduler/index.ts#createSchedulerSystem:1857-1863`
on Night ticks. **Fix:** add `DOMAIN_NIGHT_EFFECTS` keyed on active domains, or publish
`Observation.nightEffects` so coverage is attributable.

## MEDIUM-1 — Bees invisible to validation
`active-domains.ts:17` activates `bees`; `domainCapabilityMap:49-107` has no `bees` row
and no `assertBeesState` exists. Probe confirmed `bees` active with no capability row.
**Fix:** add the row (`present: Array.isArray(state.apiary)`) and extract bee checks into
a named validator called by `assertStateInvariants`.

## MEDIUM-2 — Loose opportunity predicates
`profit-opportunities.ts:481-482` (`digester`), `:492` (`bootstrap_machine`), `:510`
(`pond`) advertise enterprises without proving their state seam. **Fix:** gate on the
persisted digester/pond/fleet state.

## LOW-1 — Aquaculture validator inline
Pond checks live in `invariants-extra.ts#assertExpansionState:194-228`. **Fix:** extract
`assertAquacultureState` and call from the hub.

## Now fixed (removed from active findings)
- **MEDIUM — opportunity cap mismatch:** `lat.md/tools.md:31` now publishes "up to eight,
  capped by MAX_OBSERVED_OPPORTUNITIES" and `observe.ts:68` sets the constant to 8
  (probe: observation slice 8, full lever list 41). *committed-artifact + source-verified + runtime-probed.*

## Non-findings (verified working)
- `assertStateInvariants` has live callers on creation/restore/validated tick.
- `visibleProfitOpportunities` is recomputed per call and validates advertised tools.
- No active domain is completely devoid of validator, opportunity and some tick effect.
