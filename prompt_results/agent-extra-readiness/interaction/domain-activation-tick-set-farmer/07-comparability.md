# Stage 7 — Comparability

**Question (prompt §3.7):** confirm a pivot run stays deterministic and
comparable under the same ruleset with the enlarged domain set.

## What the design says

- `lat.md/architecture#Architecture#Rulesets and comparability` — one pinned
  realism system set, one seed-addressed RNG, one leaderboard; `resolveRunConfig`
  always resolves `rulesetId: 'realism_v1'`; difficulty only changes capital,
  event frequency and observation fidelity.
- `lat.md/simulation#Simulation core#Determinism` — seed-addressed draws isolate
  stochastic domains; canonical JSON/hashing keeps identity stable.
- `lat.md/design-decisions#Design decisions#Comparability contracts` — runs that
  claim the same benchmark must run the exact same systems in the same order.
- `README.md` — "Deterministic and replayable — seeded draws across isolated
  random streams; the same seed produces the same farm, byte for byte."

## Source-verified comparability chain

1. **One ruleset.** `src/farmbench/engine/run-config.ts#resolveRunConfig`
   always resolves `rulesetId: 'realism_v1'`; `SPATIAL_DEFAULTS` pins
   `cellM: 1, zonesEnabled: true, gridEnabled: true`; `resolveLivestockDetail`
   defaults to `individual`. `catalogSystemOptions` accepts `_rulesetId` but
   ignores it (systems.ts:77). There is no per-domain ruleset switch that an
   activation could flip.
2. **Fixed assembly inputs.** `assemblyOptionsDigest(defaultOptions)` and
   `catalog.hash` key `SYSTEM_SET_CACHE` (facade.ts:315, 320-325), so the cached
   system set depends on catalog + assembly options (resources, hooks,
   catalog-backed systems, competitor presence) — not on active domains.
3. **Fixed expected set.** `session.expectedSystems` is frozen for the season
   (dispatcher.ts:467) and asserted each tick (stage 6). Enlarging the domain
   set does not enlarge or reorder the system set.
4. **Seed-addressed draws.** `src/farmbench/core/rng.ts#uniform` draws by
   `(seed, stream, day, phase, index)` with isolated `RNG_STREAMS`; each system
   resolves the seed through `src/farmbench/engine/system-seed.ts#systemSeed`
   (no dependence on the domain list). `runTick` threads `seed: run.seed` into
   the context (facade.ts:340). Activating bees does not consume or perturb
   another domain's stream.
5. **Canonical identity.** `src/farmbench/core/canonical.ts#canonicalHash` /
   `canonicalStringify` and `src/farmbench/engine/facade.ts#stateHash` keep
   state identity stable; `scoreFarmRun` / `SCORING_POLICY_HASH` pin scoring.
   `buildLeaderboard` rejects mixed-season records and provenance mismatches
   (`runner/results.ts`), so a pivot run cannot be silently compared under a
   different ruleset.

**Effect of the enlarged domain set:** the pivot adds a new seam (`apiary`)
which is canonically omitted when absent and present after activation. Because
hashing omits absent extended keys and RNG streams are seed-addressed, a replay
of the same seed with the same tool calls remains bit-identical; the newly active
domain changes state (and therefore NAV/score inputs) only through the agent's
real actions, never through a config or system-set change.

**Runtime probe: not run.** Determinism is asserted here from the committed
contracts and call sites, not from a `--seed 1` execution.

## Verdict

- **Works:** deterministic, comparable, single-ruleset; domain growth does not
  alter the system set, order, RNG addressing, or scoring authority.
- **Residual risk (F5):** comparability relies on the expected set being derived
  from the same catalog options as the actual set; an independent domain→system
  coverage check would harden it but is not required by the shipped catalog.
