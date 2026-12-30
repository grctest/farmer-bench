# Domain derivation

## Scope

Trace `activeDomains` to see how the initial set is derived from the scenario and state, and
whether it can grow through a live tool path.

## What the code does

`src/farmbench/engine/active-domains.ts#activeDomains` is a pure derivation over state presence:

- `farm` always;
- `livestock` when `state.livestock.length > 0`;
- `apiary` + `bees` when `state.apiary.length > 0`;
- `machinery` when `state.machinery.machines.length > 0`;
- `storage` when `state.structures.length > 0`;
- `manure` when `extendedSystems.compliance.manureManagementPlan.initialFiledAt !== undefined`;
- `aquaculture` when `extendedSystems.aquaculture.ponds.length > 0`.

This matches `lat.md/state-model.md#Active domains` ("Optional enterprises activate from state
presence, not from configuration flags"). `hasDomain` simply delegates to `activeDomains` and is
called at the dispatcher prerequisite gate (`src/farmbench/runner/dispatcher.ts:1306`) and in
`availableToolsForState` (`src/farmbench/tools/registry.ts:1105`).

## Probe (seed `"1"`)

- Fresh run derives `farm, livestock, machinery, storage` (opening herd, 10 machines, 6 structures).
- `manage_bees { action: "establish" }` → `OK`; state gains an apiary colony and the ledger posts
  the hive cost; `activeDomains` becomes `farm, livestock, apiary, bees, machinery, storage`.
- `buy_livestock { head: 6 }` → `OK` but does not change the domain set (livestock already active).
- `build_fish_pond` → `FIELD_NOT_OWNED` (the seed field is leased), so the aquaculture domain is
  not reachable from the standard opening without buying land first.
- `file_report { report_type: "mmp" }` → `PREREQUISITE` (below provisional AU threshold), so the
  manure domain is not reachable at the opening herd size.

## What works / what is broken

- **Works:** the set is genuinely derived from state, not from a config flag; growth through the
  live `manage_bees` path is immediate and observable in `get_observation.domains`.
- **Missing:** the standard opening already activates `livestock` and `machinery`, and the
  aquaculture/manure derivations are gated behind land ownership / AU thresholds. On a fresh
  seed-1 farm the only reachable mid-season domain growth is `apiary` + `bees` (F5).
- **Defect (F3):** `activeEnterpriseDomains` is exported as an alias at
  `src/farmbench/engine/active-domains.ts:38` but has zero callers anywhere in `src/` or tests,
  and is not re-exported in any public barrel.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **works**, with a narrow reachable-growth surface.

