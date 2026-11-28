# README — standard-flag-neutrality farmer

Scope: one narrow systems lens — **do explicit standard flags change `stateHash` or enable realism-only physics?** Re-run against current `src/` and `lat.md/` on 2026-11-28 (Bun 1.4.5). Verdict: **PASS on hash neutrality and physics gating; PARTIAL on public observability and comparability evidence.**

The stale audit's central finding is fixed: `resolveSpatialConfig('standard', {cellM:1, zonesEnabled:true, gridEnabled:true})` now canonicalizes to the frozen `{cellM:10, zonesEnabled:false, gridEnabled:false}`, and a `--seed 1` run's `stateHash` is identical to the implicit default both at open and after four phases.

## Evidence legend

- `[SOURCE]` — direct read of current `src/` or non-test `lat.md/`.
- `[RUNTIME]` — fixed-seed `--seed 1` probe executed this re-run (`/tmp/opencode/probe-b21/probeA.ts`).
- `[ARTIFACT]` — checked-in file or named test.

## Stage documents

1. [Orientation](01-orientation.md) — what config the agent can see and pass.
2. [Ruleset parsing](02-ruleset-parsing.md) — `parseRulesetId` fails closed.
3. [Spatial resolution](03-spatial-resolution.md) — `resolveSpatialConfig` canonicalization (fixed).
4. [Hash neutrality](04-hash-neutrality.md) — seed-1 hashes equal at t0 and after 4 phases.
5. [Physics gating](05-physics-gating.md) — no rasters/zone systems under `standard`.
6. [System order](06-system-order.md) — `CANONICAL_SYSTEM_ORDER` and `runTick` divergence guard.
7. [NAV comparability](07-nav-comparability.md) — no config-stripped digest.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what is observable through tools.

## Findings index

See [findings-and-fixes.md](findings-and-fixes.md): 3 Medium, 2 Low; no High/Critical remain.

## Now-fixed since the stale audit

- Explicit standard `cellM:1` no longer forks `stateHash` (`run-config.ts#resolveSpatialConfig:153-159`, commit `d65e9624`). `[SOURCE][RUNTIME]` Hashes: implicit `09ca647b…`, explicit `STANDARD_SPATIAL` identical, explicit `cellM:1` identical; after 4 phases all `76e98f0c…`.
- `parseRulesetId` rejects unknown rulesets and resolves `standard` exactly as documented (unchanged, re-verified). `[SOURCE][RUNTIME]`

## Probe command

```
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeA.ts
```

No source, test, config, doc, prompt, golden artifact, or folder outside this output folder was modified.
