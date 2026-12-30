# 01 — Orientation

_Stage 1 of the operational loop: do observation tools surface the active-domain set, each
domain's opportunity entries and enabling tools before the agent acts?_

## What the docs promise

- `lat.md/state-model.md#Active domains`: optional enterprises activate from state presence;
  `activeDomains` / `hasDomain` resolve what is live and `domainCapabilityMap` reports
  capabilities.
- `lat.md/tools.md#Observations`: `buildObservation` publishes a bounded `opportunities` list
  "so newly active domains rotate into view"; each entry carries `tool`, `label` and `requires`;
  the full lever list is served by `get_profit_levers`.

## What the code does (source-verified)

- `get_observation` → `buildObservation` puts `domains: activeDomains(state)` and
  `capabilities: domainCapabilityMap(state)` on the payload
  (`src/farmbench/engine/observe.ts:6029-6030`).
- `activeDomains` (`src/farmbench/engine/active-domains.ts:11`) is a pure fold over state:
  `farm` always; `livestock` on herd; `apiary`+`bees` on colonies; `machinery` on machines;
  `storage` on structures; `manure` on `extendedSystems.compliance.manureManagementPlan.initialFiledAt`;
  `aquaculture` on pond count.
- The same `activeDomains` gates the tool surface at two live points:
  `src/farmbench/tools/registry.ts:1105` (`availableToolsForState`, `tool.prerequisite`) and
  `src/farmbench/runner/dispatcher.ts:1306` (per-call prerequisite rejection), and the
  rejection payload discloses the live set (`dispatcher.ts:1314`).
- Domain-specific tools are registered and offered unconditionally (`manage_bees`,
  `build_fish_pond`, `stock_fish_pond`, `manage_manure`, `file_report` all sit in
  `availableTools` at 520 count before and after activation — probe 01).

## What actually happens (runtime-probed, seed 1)

| Surface | Initial | After apiary | After manure | After aquaculture |
|---|---|---|---|---|
| `activeDomains` | farm, livestock, machinery, storage | + apiary, bees | + manure | + aquaculture |
| `get_observation.domains` | same | same | same | same |
| `get_observation` opportunity slice (8) | sell_cull, poultry, crop, livestock_processing, herd, health, bootstrap_herd, buy_ppe | sell_cull, **bees**, poultry, crop, … | unchanged | sell_structure, bees, poultry, crop, livestock_processing, herd, health, bootstrap_herd |
| `availableTools` | 520 | 520 | 520 | 520 |

- The active-domain set is surfaced faithfully and refreshes after every activation.
- `get_observation` also carries per-domain detail views (`apiary`, `ponds`,
  `manureReadiness`) once the domain has state, so a domain is not wholly invisible.
- `bees` (relevance 35) rotated straight to the top of the observation slice.
- **`pond` did not** — see [04-opportunity-coverage.md](04-opportunity-coverage.md).

## Broken or missing for an agent

1. **No per-domain coverage readout.** `get_observation` exposes `domains` and a bounded
   `opportunities` slice, but never says which domains have a validator, a lever or a Night
   effect. The richer `domainCoverageView` (with `active`/`state`/`tools`/`opportunities` per
   enterprise) exists only in the dashboard session layer
   (`src/_elysia/app/src/sessions/observation.ts:5152`), not in the provider observation.
   An agent cannot detect an invisible domain from the status view.
2. **`capabilities` omits `farm` and `bees`** even though `domains` includes them, because
   `domainCapabilityMap` only enumerates seams with their own state predicates
   (`src/farmbench/engine/active-domains.ts:49`).
3. **Manure has no lever to surface** at all — see findings F1.

## How to fix

- Add a compact per-domain coverage summary to `buildObservation` (or to `get_observation`
  from the session layer) that joins `activeDomains`, the per-domain opportunity count from
  `PROFIT_OPPORTUNITIES`, and the owning validator labels from `stateInvariantVerdicts`.
- Either include `farm`/`bees` rows in `domainCapabilityMap` or label `capabilities` as
  "optional seams only" in the observation contract.
- Add the missing `manure` lever (F1) so every active domain has at least one opportunity entry.

Evidence: `probes/probe-01-domain-activation-orientation.seed1.ts` (+ `.out`), section
`initialObservation` / `establishApiary` / `manureActivation` / `aquacultureActivation`.
