# Stage 5 - System-set construction: is the tick list fixed regardless of domains?

## Design intent

`lat.md/simulation.md#Tick ordering` and
`lat.md/architecture.md#Rulesets and comparability`: one choke point runs a fixed
system set; the set must not vary with the domain set, so seasons stay comparable.

## What the code does

- `standardSystemNames` (`src/farmbench/engine/systems.ts:142-160`) is a pure
  function of `StandardSystemOptions`: `climate`, `events` (option), `scheduler`,
  `agronomy`, `livestock` (option), `apiary` (option), `aquaculture` (always),
  `machinery`, `labor`, `markets`, `supplyShocks` (option), `competitors`
  (option), `finance`. It never receives `FarmState` or a domain list.
- `createStandardSystems` (`systems.ts:163-231`) builds the same list; the
  aquaculture slot is unconditional (`:199`) and its runner early-returns unless
  it is Night with stocked ponds (`src/farmbench/engine/animal-enterprises.ts:807-818`).
- `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:33-50`) is the fixed
  16-slot order; `validateSystemOrder` (`tick.ts:144-163`) rejects unknown,
  duplicate or out-of-order systems.
- Session assembly happens once at `createSession`
  (`src/farmbench/runner/dispatcher.ts:416-446`) from catalog options
  (animals, apiary, crops, events, grain handling, supply shocks, competitors),
  never from `activeDomains`.
- `facade.endPhase` (`src/farmbench/engine/facade.ts:303-329`) builds the same
  option set and caches the system list by catalog hash plus an options digest
  (`facade.ts:49-77`, `:319-329`); domains are not part of the digest.

## What works

The invariance is structural, not incidental: there is no code path from
`activeDomains`/`hasDomain` into `systems.ts` or `tick.ts` (grep over `src/`
shows `hasDomain` only in `active-domains.ts`, `tools/registry.ts` and
`runner/dispatcher.ts`). Adding an enterprise can therefore not add or remove a
tick system, which is exactly the prompt's guarantee.

## What is broken or missing

- The *observation* contradicts this by displaying a domain-derived system list
  (F1, stage 6): the agent sees the set change on activation even though the real
  set did not.
- `standardSystemNames`'s doc comment says events/livestock/apiary/supplyShocks/
  competitors run "when their option is present" while `aquaculture` is
  unconditional; that asymmetry is intentional but not explained in
  `lat.md/simulation.md#Tick ordering`. Documentation nit only.

## How to fix

No change to construction. Fix the observation (F1).

## Runtime status

Not re-probed.
