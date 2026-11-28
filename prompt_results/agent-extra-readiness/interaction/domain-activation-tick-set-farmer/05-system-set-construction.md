# Stage 5 — System-set construction

`createStandardSystems`/`standardSystemNames` must return the same system set regardless of active domains.

## Intent (docs)

`lat.md/simulation.md#Tick ordering`: the canonical order is fixed and asserted; `lat.md/architecture.md#Rulesets and comparability`: a stable set is required for deterministic seasons.

## Source-verified

- `src/farmbench/engine/systems.ts#standardSystemNames:144` and `#createStandardSystems:165` build from one ordered option set; neither reads `activeDomains` or `state`. **[source-verified]**
- `runner/dispatcher.ts#createSession:426-427` builds `systems` and `expectedSystems` from the same `systemOptions` at session creation (`:398-427`). **[source-verified]**
- `engine/facade.ts:293,302` reuses a cached system set by catalog hash / competitor flag / ruleset, not by active domains. **[source-verified]**

## Verdict

**Works.** The tick-system set is structurally independent of domain activation. Latent risk only: `expectedSystems` is captured once (F3).
