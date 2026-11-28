# Stage 1 — Orientation

Do observation tools surface active domains and enabling activation tools before the agent acts?

## Intent (docs)

`lat.md/state-model.md#Active domains`: capability reports distinguish absent from misconfigured state.

## Source-verified

- `src/farmbench/engine/observe.ts#buildObservation:2540-2541` publishes `domains: activeDomains(state)` and, as of commit `b22a8a34`, `capabilities: domainCapabilityMap(state)` (`:1743`, `:2541`). **[source-verified] [committed-artifact]**
- No `systems`/`systemNames` field exists in `Observation` (grep over `observe.ts` finds none). **[source-verified]**
- Activation tools are registered: `tools/livestock/livestock.ts:99` (`buy_livestock`), `tools/livestock/apiary.ts:45` (`manage_bees`), `tools/registry/machinery.ts:876` (`buy_machine`). **[source-verified]**

## Verdict

**Partial.** Domains, capability rows and enabling tools are visible; the tick-system set is not, so the before/after comparison central to this lens cannot be made through `get_observation` (F2).
