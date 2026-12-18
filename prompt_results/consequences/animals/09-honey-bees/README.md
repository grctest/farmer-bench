# Consequence audit - honey bees (`bees`)

Source-first audit of the consequences of neglected, starved, untreated, misplaced or
overexposed apiary colonies, from sugar-syrup starvation and mite-treatment failure through
dearth, queen failure, weak colonies, pollination failure, pesticide drift and tainted honey
to winter loss, grade C honey, buyer refusal and carry-over.

## Scope

- Enterprise: catalog species `bees` - housing `apiary`, feed `sugar-syrup`, products
  `honey_extracted` and `pollination`, `max_colonies` 30. Colonies use persisted `B-<n>` ids
  allocated by `src/farmbench/engine/apiary-gates.ts#allocateColonyId`; a persisted
  `apiaryColonyHighWater` mark prevents id reuse. No colony id or count in this audit is
  invented: every id comes from that allocator.
- Strictly coupled systems only: honey grade and storage, pollination contracts and crop
  bloom, spray work orders and pollinator notices, buyer standing, neighbour beekeepers,
  apiary chores and harvest labour, apiary NAV and forced-liquidation haircut.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (default); repeat seeds `2` and `3` are specified by the prompt but **not executed** - no runtime probe is authorized |
| Ruleset | `standard` is the prompt default label; **source note**: `src/farmbench/engine/run-config.ts#resolveRunConfig` always resolves `realism_v1` |
| Opening scenario | canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`); the opening apiary is empty, so every colony is established through `manage_bees action=establish` |
| Observability / detail | `full` / livestock detail `herd` (prompt default); **source note**: `src/farmbench/engine/run-config.ts#resolveLivestockDetail` defaults to `individual` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for winter survival and carry-over (specified, not executed) |

## Evidence classes

- **source-verified** - read in current `src/farmbench/**`, `tests/**` or catalog JSON in this
  session; the claim cites the symbol.
- **committed-artifact** - a checked-in artifact (`docs/reference/**`, `CHANGELOG.md`, test
  files) that was read, not re-executed.
- **runtime-probed** - **none**. No dispatcher probe, test, lint, typecheck, `lat check`,
  full check or live provider was run. The optional fixed-seed public-dispatcher probe was
  not authorized by the operator.
- **historical** - prior `prompt_results/**` audits, used only as leads.

A helper, constant, notice or schema without a live caller is not credited as an implemented
consequence.

## Overall verdict

**Partially functional.**

- **Technical support: partially supported.** The colony engine, mite damage gate, winter
  ration/starvation assessment, smoke taint, honey grading, storage degradation, colony id
  high-water, contract reconciliation and once-keyed settlement are real and wired
  (`src/farmbench/engine/bees.ts#createApiarySystem`, `#updateColony`,
  `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`,
  `src/farmbench/engine/apiary-gates.ts#allocateColonyId`,
  `src/farmbench/engine/apiary-booking-fee.ts#pollinationSettlementOnceKey`). But the paid
  smoke-cleanup recovery writes an `undefined` field that canonical hashing rejects, harvested
  honey lots are untraceable at every cash outlet, the requeen recovery cap is never cleared,
  and pollination contract delivery ignores zoned stands.
- **Economic support: partially supported.** Mite/winter losses and honey grade reach NAV
  (`src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`,
  `#computeNav`), and feed/treatment/requeening have real costs. But the only agent-reachable
  pollination contract direction is `rent-out` against the farm's own fields, paying the farm
  a fee with no counterparty; the honey oversupply discount has no writer; and honey cash
  sales are refused for engine-minted lots.

## Coverage caveats

- No runtime evidence: seeded mite growth, winter-loss draws, drift draws and honey grade
  settlement are derived from source, not observed.
- A 365-day run cannot mature the three-season lime rule or multi-year buyer standing; the
  730-day horizon is specified but not executed.
- Prior apiary audits in this folder are historical leads only; their claims were re-checked
  against current source and are reconciled in `findings-and-fixes.md`.
- The committed `docs/reference/tools/apiary.json` shard predates the current generated
  `manage_bees` schema and is treated as historical; the live schema is derived from
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
