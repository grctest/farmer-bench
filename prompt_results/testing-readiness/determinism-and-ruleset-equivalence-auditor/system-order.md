# Invariant 5 — System order

**Verdict: GUARDED.** A divergent system set throws instead of silently changing physics; order, duplicates and unknown names are rejected in `runTick`. The set guard is conditional on the caller supplying an expected set.

## Intent (docs)

- `lat.md/simulation.md#Tick ordering` — one choke point runs every phase tick in canonical order and rejects divergent system sets.
- `lat.md/design-decisions.md#Comparability contracts` — `CANONICAL_SYSTEM_ORDER` fixes order; `assertSameSystemSet` rejects missing/extra systems; `standardSystemNames` is the single expected-set contract.
- `lat.md/architecture.md#Rulesets and comparability` — `runTick` throws on system-set divergence so silent physics changes break loudly.
- `lat.md/finance.md#Night settlement` / `lat.md/design-decisions.md#Hash order` — subsystem order is hash order.

## Reality (source)

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (`:18-34`) — frozen 15-name list; `clock` advanced directly by `runTick`, `scoring`/`observation` are reporting passes with no factory (`:15-17`, `:36-50`).
- `#runTick` (`:71-97`) — if `expected !== undefined` calls `#assertSameSystemSet` (`:78-80`), always calls `validateSystemOrder` (`:81`), advances clock (`:86-89`), runs each system in array order (`:90-92`), then `assertStateInvariants` unless `validate:false` (`:93-95`).
- `#assertSameSystemSet` (`:104-118`) — compares by name; throws with missing/extra lists.
- `validateSystemOrder` (`:121-140`) — rejects unknown name (`SYSTEM_INDEX` lookup), `clock`, duplicates, and any non-increasing index.
- `src/farmbench/engine/systems.ts#standardSystemNames` (`:106-123`) and `#createStandardSystems` (`:126-178`) are kept in sync by comment contract (`:98-105`).
- Guard is wired in both callers: `src/farmbench/engine/facade.ts#endPhase` resolves `expected = standardSystemNames(defaultOptions)` when callers omit systems (`:260-262`, passed at `:277-283`); `src/farmbench/runner/dispatcher.ts#createSession` stores `expectedSystems` (`:342`) and `phase-advance.ts:105` passes it to `endPhase`.

## Runtime evidence (seed 1, `probe-system-order.ts`)

| Probe | Result |
|---|---|
| `assertSameSystemSet(systems, standardSystemNames(...))` | NO THROW |
| Remove `finance` from systems | THREW `tick systems must match the expected set exactly; missing [finance], extra []` |
| Add extra `supplyShocks` to a standard set | THREW `... missing [], extra [supplyShocks]` |
| Swap two systems in `runTick` | THREW `tick systems must follow canonical order; scheduler is out of order` |
| Duplicate a system in `runTick` | THREW `duplicate tick system: climate` |

No silent physics change was possible in these probes.

## Caveats / limits

- `runTick` only runs `#assertSameSystemSet` when `expected` is supplied (`tick.ts:78`). A direct caller that passes a custom `systems` array without `expected` gets order/duplicate validation but **not set-completeness** validation. Both production paths do supply it, so this is a latent API hazard rather than an observed divergence.
- `RunTickOptions.validate` defaults to `true` (`tick.ts:57-60`), but `facade#endPhase` overrides it to validate only on Night close or with `validateAlways` (`facade.ts:263-265`); the set/order guards are independent of that optimization.
- Cross-relevance: `agent-readiness-v2/integrated-two-enterprise-farmer/stage-5-work-order-interaction.md:37` proposes moving a `trafficable` write into climate — an example of a change that would alter golden hashes; the set/order guard would *not* catch a same-set behavioral change, which is why golden fixtures (`lat.md/testing.md#Golden runs`) are the complementary tripwire.

## Proposed fixes (prose only)

1. Make `expected` required in `src/farmbench/engine/tick.ts#runTick` (or default it to `standardSystemNames({})`) so no caller can omit the completeness guard; keep `validate:false` only for validated Night-close cadence as the option documents.
2. Add a comment/assertion in `src/farmbench/engine/finance-system.ts#createFinanceSystem` tying subsystem order to hash order (already documented in `lat.md/finance.md#Night settlement`) so a reorder is caught by golden review.
3. Preserve the current behavior that set divergence throws; do not weaken it to a warning.
