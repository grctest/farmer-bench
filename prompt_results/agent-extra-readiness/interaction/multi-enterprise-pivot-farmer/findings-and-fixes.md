# Findings and fixes — multi-enterprise pivot farmer

Severity: HIGH = claimed pivot mechanic cannot work on the live path; MEDIUM = works but coverage/visibility gap; LOW = clarity or design note.

## MEDIUM-1 — `buy_land` cannot grow `activeDomains`

`src/farmbench/engine/active-domains.ts#activeDomains` (11–35) has no `land` domain; `farm` is always active and land tenure lives in `state.land.parcels`. Runtime probe: `buy_land({parcelId:'river_bottom_80'})` returned `INSUFFICIENT_FUNDS` (42,432,000¢ vs 5,675,000¢ cash), so no domain change was even observable — and a successful purchase would still leave `activeDomains` unchanged.

**Fix**: either add `land` to `activeDomains` keyed on an owned parcel and a matching `domainCapabilityMap` row, or amend the persona/docs to state that land purchase changes tenure within the `farm` domain, not the active-domain set. Add `financed: true, amountCents: <down payment>` plus a prior `borrow_operating_line` call when probing land at seed 1.

## MEDIUM-2 — `domainCapabilityMap` has no `bees` (or `farm`) entry

`src/farmbench/engine/active-domains.ts#domainCapabilityMap` (49–107) registers livestock, apiary, machinery, storage, manure, aquaculture and `extendedSystems`. `activeDomains` activates `apiary` and `bees` together (16–18), but live validation (`assertDomainCapabilities`, 110–118) cannot check a bee-specific seam. Runtime probe: after `manage_bees establish` created `B-001`, `activeDomains` contained `bees` while the capability map had no `bees` row.

**Fix**: add a `bees` capability row with `present: Array.isArray(state.apiary)` and a `farm` row with `present: Array.isArray(state.fields) && state.fields.length > 0`; keep `assertDomainCapabilities` as the single consumer.

## MEDIUM-3 — `assertSameSystemSet` is skipped when callers pass explicit systems

`src/farmbench/engine/tick.ts#assertSameSystemSet` (113–127) is only called when `expected !== undefined` (`runTick:87-89`). `src/farmbench/engine/facade.ts#endPhase` resolves `resolvedExpected` to `standardSystemNames(defaultOptions)` only when `systems === undefined` (300–302). A caller supplying explicit systems gets order validation but no set-equality check, weakening the "pivot cannot change the tick-system set" guarantee.

**Fix**: in `facade.ts#endPhase`, compute `standardSystemNames(defaultOptions)` unconditionally and pass it as `expected` by default, even when explicit `systems` are supplied; allow an opt-out only with an explicit sentinel.

## LOW-1 — Plan baseline is not part of `Observation`

`buildObservation` (`engine/observe.ts#buildObservation`) emits `domains`, `capacity`, `cashFlow` but no `farmPlan`; the agent must call `get_farm_plan_status` separately to see its baseline. `domainCapabilityMap` is likewise absent from the observation.

**Fix**: add optional `farmPlan` and `capabilities` fields to `src/farmbench/engine/observe.ts#Observation`, populated from `latestFarmPlan(state)` and `domainCapabilityMap(state)` in `buildObservation`.

## Non-findings (verified working)

- `recordFarmPlan` amendment is real and queryable (`revision 1`, `supersedes`) — runtime-probed.
- Three of four pivot tools mutate state and post cash/ledger effects — runtime-probed.
- `createStandardSystems` never reads active domains, so system-set invariance holds structurally — source-verified.
- `assertStateInvariants` has live callers on run creation, restore, tick and validated Night close — source-verified.
