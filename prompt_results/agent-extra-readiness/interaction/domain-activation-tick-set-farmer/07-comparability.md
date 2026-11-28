# Stage 7 — Comparability

A pivot run must stay deterministic and comparable under the same ruleset with an enlarged domain set.

## Intent (docs)

`lat.md/architecture.md#Rulesets and comparability`; `lat.md/design-decisions#Comparability contracts`.

## Source-verified

- The seeded draw design (`core/rng.ts#uniform`) addresses draws by seed/stream/day/phase/index, not by domain count; adding a herd or machine changes state presence but not the system factories (`systems.ts:165`). **[source-verified]**
- `facade.ts:285-302` caches the system set by catalog/ruleset hash, so same-ruleset runs share the same set while domains grow. **[source-verified]**

## Verdict

**Works, with a latent caveat.** Comparability is preserved today; a mid-session catalog or ruleset swap would leave `expectedSystems` stale while the assertion still passes against the stale list (F3). No public tool performs such a swap.
