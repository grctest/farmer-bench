# Perennial orchard / vineyard farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/17-perennial-orchard-vineyard-farmer.md`, re-derived from the current source tree on **2026-12-28**.

## Audit header

| Field | Value |
|---|---|
| Seed | fixed seed `1` (declared; no runtime probe executed) |
| Ruleset | standard (`configId: 'standard'`, standard scoring policy v4) |
| Opening scenario | `buildStartingState(catalog)` standard opening: one leased 40-acre field `F-001`, cash 10,000,000c, operating line 5,000,000c, 10-machine opening fleet, opening inventory/livestock |
| Horizon | 365 days; `yearIndex 0`, day 1 morning → day 365 evening (4 phases/day, `DAYS_PER_CROP_YEAR = 365`) |
| Evidence classes used | `source-verified` (all claims); `historical` only where a prior report is named |

## Overall verdict

**Partially functional** — source-verified, runtime not re-probed.

- **Technical support:** every stage of the perennial lifecycle is wired end to end in source: 9 public tools registered once in `TOOL_REGISTRY`, dispatched through `invokeTool`, mutating persisted block state with ledger postings, structure NAV, alerting and invariants. Nothing in the block loop is a placeholder or shadow registration. No fixed-seed dispatcher run was executed (not authorised), so runtime success is **not claimed**.
- **Economic result:** the non-strawberry profiles cannot bear within the scored horizon at all (bearing ages 3–5 against a 1-year horizon) — arithmetically proved below. The only in-horizon monetisable profile (`strawberry`, bearing age 1) has a positive source-arithmetic gross margin (~+2.9M to +4.2M c per 40 acres, before owner hours) **but** its cheapest establishment (22,080,000c with `spur_pruned`) exceeds the standard opening's entire cash + operating line (15,000,000c), so the persona is unreachable on a normal opening without fire-selling the fleet.

## Report contents

- [verification.md](verification.md) — symbol anchors, commands, source arithmetic, limits
- [01-orientation.md](01-orientation.md) — profiles, status, field status, observation
- [02-establishment.md](02-establishment.md) — `establish_perennial_block`
- [03-annual-care.md](03-annual-care.md) — `prune_perennial_block`, `thin_perennial_fruit`
- [04-yield-path.md](04-yield-path.md) — `record_block_yield` vs `harvest_perennial_block`
- [05-monetization.md](05-monetization.md) — `harvest_perennial_block` → `sell_perennial_fruit`
- [06-exit.md](06-exit.md) — `remove_perennial_block`
- [07-profit-and-boundary.md](07-profit-and-boundary.md) — 365-day reconciliation and boundary proof
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios

## Evidence summary

| Check | Result |
|---|---|
| Registered block tools | 9 (prompt text says "eight"; see F-11) |
| Duplicate registrations | 0 |
| Prompt-cited source anchors resolved | 33/33 (+3 supplementary anchors in verification.md) |
| Prompt-cited `lat.md` documents resolved | 20/20 |
| Source-verified stage traces | 7/7 |
| Runtime probes | 0 (none authorised) |
| `bun test` / check chain / model provider | not run (per instructions) |

## Method

1. Read the instructed `lat.md/` documents, root `README.md` and `CHANGELOG.md`; did not read `plans/`, `deferred/`, or prior audit folders for status.
2. Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → ledger/NAV/scoring → invariants/observation.
3. Checked callers of every named helper; recorded zero-caller helpers as findings.
4. Did not modify `src/`, tests, catalogs, config or `lat.md/`.
