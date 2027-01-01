# The standard-flag-neutrality farmer

Audit for `prompts/extra-prompts/spatial/07-standard-flag-neutrality-farmer.md`.
Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29 with
fixed-seed (`--seed 1`) runtime probes.

## Verdict

**Post-implementation pass (2026-12-31) — explicit default spatial flags are hash-neutral; non-default grid/zone flags are pinned to the single realism mode; cellM is threaded into the opening grid; full spatial config is recorded in provenance/manifest and guarded by a validity parity check.**

This updates the original audit verdict below, whose evidence is kept intact.
The original audit's failing items (F1–F6) are all now Implemented and
verified; see `findings-and-fixes.md#Implementation status`.

Original audit verdict (2026-12-29), retained for provenance:

**Conditional pass — default-equivalent explicit flags are hash-neutral; non-default spatial flags are hash-changing but physics-inert.**

- An explicit `spatial` override equal to `SPATIAL_DEFAULTS` produces the exact
  same `stateHash` and NAV as the implicit default at opening, after 16 phases
  and after 40 phases (seed 1). This part of the guarantee is live and correct.
- The broader "explicit flags are live, observable and hash-neutral" claim
  fails: `spatial.gridEnabled`, `spatial.zonesEnabled` and `spatial.cellM` are
  written into `state.runConfig` and therefore **do** change `stateHash` for
  any non-default value, yet **no engine system reads them**. The grid and zone
  physics keep running unchanged. The flags are advisory provenance, not
  physics controls.
- The agent can see the resolved config (`get_run_config`) but has no public
  tool that can pass a spatial override; `createRun` is the only live path,
  which is harness/operator-level rather than agent-level.
- NAV is unaffected by every spatial override, so equal NAV can and does hide
  stateHash drift (verified directly).
- 365-day year evidence was not produced live (see `verification.md`); the
  probe horizon was 40 phases (10 days) plus source verification.

## Evidence summary

| Stage | Result | Evidence |
|---|---|---|
| 1 Orientation | `get_run_config` exposes `rulesetId` + `spatial`; no agent tool accepts a spatial override | runtime probe |
| 2 Ruleset parsing | `resolveRunConfig` always resolves `realism_v1`; override cannot change it | runtime probe + source |
| 3 Spatial resolution | explicit equal-default override resolves byte-identically to default | runtime probe |
| 4 Hash neutrality | equal at opening, 16 phases and 40 phases (seed 1) | runtime probe |
| 5 Physics gating | FAIL: `gridEnabled:false` changes hash but grid/zone physics still run | runtime probe (`get_grid_status`) |
| 6 System order | unchanged 16-slot order and 13-name session set; divergence throws | runtime probe + source |
| 7 NAV comparability | equal NAV across differing hashes confirmed (`scoreFarmRun` has no stateHash) | runtime probe + source |
| 8 Evidence and settlement | short fixed-seed probes only; no committed seed-1 year artifact | limitation |

## Report contents

- [verification.md](verification.md) — evidence classes, probes, anchors, limitations
- [system-contracts.md](system-contracts.md) — contracts from `lat.md` and live-caller chains
- [01-orientation.md](01-orientation.md)
- [02-ruleset-parsing.md](02-ruleset-parsing.md)
- [03-spatial-resolution.md](03-spatial-resolution.md)
- [04-hash-neutrality.md](04-hash-neutrality.md)
- [05-physics-gating.md](05-physics-gating.md)
- [06-system-order.md](06-system-order.md)
- [07-nav-comparability.md](07-nav-comparability.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

Evidence classes: `source-verified` and `runtime-probed` (`--seed 1`, fixed
deterministic runs). No live model provider was invoked. Probe scripts were
run from `/tmp` so the committed `probes/` folder was left untouched.
