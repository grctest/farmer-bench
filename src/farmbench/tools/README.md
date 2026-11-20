# Agent Tool Layer

This folder defines the tools exposed to an agent and translates validated requests into engine operations. Tool availability, descriptions, argument schemas, and handlers are registered in-process; top-level files implement cross-cutting contracts plus work-order handler groups that call engine mutators directly, while herd domains live in [livestock/](./livestock/) and the remaining domains in [registry/](./registry/README.md).

Conventions (enforced by tests where noted):

- One domain, one home: new herd-domain tools go in `livestock/` (see its
  index), new work-order tools in the top-level `registry-work-order-*.ts`
  files, everything else in `registry/`. Do not create new top-level
  `registry-*.ts` handler files; the file-size gate is satisfied by narrowing
  coupling, not by mechanical splits.
- One-way imports: domain modules import engine/catalog/core, shared
  `registry-types.ts`, and each other — never back into the registry entry
  files. The one known exception is `registry-work-order-harvest.ts`, which
  reuses `registry-work-orders.ts` builders directly; breaking that edge
  (extract shared builders into a sibling module both import) is tracked
  follow-up work, not a pattern to copy.
- One key spelling: public tool JSON is camelCase. The invoke boundary
  (`normalizeToolArgKeys` in `registry-types.ts`) mirrors the legacy
  snake_case id aliases (`herd_id`, `premises_id`, `colony_id`) forward, so
  agents sending either spelling behave identically; `dry_run` is the public
  preview flag and is never renamed. Tool code reads `stringArg`, not
  `stringArgAny`, for aliased ids.
- One registration site per tool: `assign_task` and `pay_bonus` live in
  `registry/labor.ts`, `configure_machine` in `registry/machinery-configure.ts`.
  `registry/foundation.ts` only holds the graduated read tools. One dry-run
  wrapper: `withDryRunEntries` over the `DRY_RUN_DOMAINS` set in `registry.ts`.
- The exact tool-name union is pinned by
  `tests/unit/tools/registry-inventory.test.ts`: adding or removing a tool
  requires updating that list in the same change.

| File/folder                                                              | Purpose                                                                                                                          |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| [registry.ts](./registry.ts)                                             | Canonical tool lookup, phase filtering, and schema export.                                                                       |
| [registry-types.ts](./registry-types.ts)                                 | Shared tool contracts, argument/phase helpers, and arg-key normalization.                                                        |
| [dry-run.ts](./dry-run.ts)                                               | Non-mutating dry-run previews wrapping machinery, labor, market, and finance domains.                                            |
| [work-order-label-checks.ts](./work-order-label-checks.ts)               | Full product-label checker for spray requests (drift, wind, pollinators, REI, buffers, RUP).                                     |
| [livestock/](./livestock/)                                               | Single home for herd domains: livestock, bees, and apiary handlers plus the domain index consumed by the registry.               |
| [registry-work-orders.ts](./registry-work-orders.ts)                     | Crop and field work-order creation/activation dispatcher, including fertilizer product, rate, stock, and reservation validation. |
| [registry-work-order-activation.ts](./registry-work-order-activation.ts) | Work-order activation and resume: machine/operator binding, REI, calibration, CDL, wellbeing gates.                              |
| [registry-work-order-harvest.ts](./registry-work-order-harvest.ts)       | Harvest work-order creation with maturity, trafficability, and price/stand checks.                                               |
| [registry-work-order-planting.ts](./registry-work-order-planting.ts)     | Planting work-order creation with yield-ceiling, soil-service, frost, and replant guards.                                        |
| [registry-work-order-zones.ts](./registry-work-order-zones.ts)           | Zone request parsing and multi-zone planning helpers.                                                                            |
| [registry/](./registry/README.md)                                        | Domain-specific tool definition fragments composed by the registry.                                                              |

**Plan fit:** this is M6 and the tool framework in [Plan 17 §6.5](../../../plans/17-implementation-spec.md), aligned with the tool registry authority in [Plan 24 §3.5](../../../plans/24-canonical-spec.md). The generated tool schema and runtime availability should remain consistent with the registry.
