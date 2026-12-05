# 107 Stage 3 — Hired capacity

**Stage verdict: FUNCTIONAL with friction.** Hired hands arrive at bounded,
seeded cost/skill and really execute queued work (pooled capacity formula
splits owner share from hired share). Friction: no coverage-size guidance
(F107-01) and lifecycle illness is not folded into the capacity multiplier
(F107-02).

## Evidence matrix

| Gate | Evidence | Exact symbol |
|---|---|---|
| Exposed | `hire_worker` (labor, `M/A/E`, `available: externalLaborAllowed`), `get_hire_market` seeded pool read, `manage_workforce` hire alias reusing the same handler. `hire_worker` is **not** owner-capability-blocked (not in `OWNER_CAPABILITY_TOOLS`). | `tools/registry/labor.ts#laborToolEntries` (`hire_worker`); `owner-exposure.ts#OWNER_CAPABILITY_TOOLS` |
| Reachable | Seeded market pool 12–16 (6–9 crunch), surge multiplier by season phase, reliability desperation band 0.6–0.98; declared skill capped at pool ceiling (excess echoed `ignoredArgs`); worker id `W-owner` reserved (`WORKER_ID_RESERVED`); span-of-control headcount cap. Cash must cover hiring cost up front. | `labour-management.ts#hireMarketPoolSize`, `#hireSurgeMultiplier`, `#hiringCostCents`; `labor.ts` hire handler |
| Executed | Handler posts hire cost (debit `labor`, credit `cash`), upserts worker seam (`reliabilityScore`, `noShowProb`, comp flag default covered). Short-notice cover while owner unavailable adds published `URGENCY_HIRE_PREMIUM_CENTS` (5,000c). Onboarding ramp 14d (×1.25 hours while ramping, skill floor). | `labor.ts` hire handler; `labour-ramp.ts#onboardingRampDays` |
| Effective | `phaseCapacity.crewHours = window × ((crew−1) × workerFactor + ownerCapacityMultiplier × fatigueFactor)` — hired hands substitute hour-for-hour for the missing owner share; scheduler binds orders to employed, qualified workers (`operatorQualifiedForOperation`) and W-owner is refused while unavailable. | `scheduler/capacity.ts#phaseCapacity`, `#capacityResourcesForState`; `scheduler/index.ts#operatorQualifiedForOperation` |
| Effective (gap) | `ownerCapacityMultiplier` reads the **injury seam only**: lifecycle-ill/retired owners without an injury seam get multiplier 1 in pooled capacity (`crewHours` still counts a full phantom owner share) even though W-owner binding is refused. See F107-02. | `capacity.ts` (`ownerCapacityMultiplier(injurySeam)`); `wellbeing-system.ts#ownerCapacityMultiplier` |
| Observable | Hire response returns market index/skill/wage ask, surge, urgency premium, ramp days; `get_hire_market` publishes the pool; observation publishes crew hint/`get_action_capacity` chore reservations. | `labor.ts` hire response |
| Settled/durable | Worker record persists; Night fatigue recovery (12 pts) + pay accrual (Stage 4); resignation risk rises with fatigue/late pay. | `labor-system.ts` Night crew pass (`runNightDomainPasses` on both paths) |
| Repeatable/economical | Second hire bounded by pool/span/cash; wage within catalog bands (caller wage above ask overridden). Economics: $50 base + surge + $50 urgency is cheap vs. a lost planting window, but wages accrue daily — agent must size the crew (F107-01) to avoid paying for idle hands. | `labor.ts` hire handler |

## Trace

`hire_worker` → seeded candidate → ledger hire cost → `state.labour.workers`
+ seam → scheduler capacity pool → bound work orders execute under hired
operator ids → Night fatigue/pay. The owner-unavailable state is priced at
hire time (`isOwnerUnavailable(injury, lifecycle)`) — the one place the
lifecycle *is* read for cover.
