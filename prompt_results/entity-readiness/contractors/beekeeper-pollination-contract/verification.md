# Verification - beekeeper pollination contract

## Fixed audit parameters

| Parameter | Value |
|---|---|
| Seed | `contractors-beekeeper-pollination-contract` (recorded for any future probe; no probe was run) |
| Ruleset | `realism_v1` - the single shipped ruleset, zones and 1 m grid enabled (`src/farmbench/engine/run-config.ts:233`; `SPATIAL_DEFAULTS`) |
| Opening scenario | `buildStartingState(catalog)` on the default home-place farm: day 1, year 0, one field, empty apiary, 10,000,000c cash, neighbours from the catalog (`src/farmbench/engine/scenario.ts:752-790`) |
| Horizon | 365 days / 4 phases / 1,460 ticks |
| Prompt file | `prompts/plan-prompt/contractors-16-beekeeper-pollination-contract.md` |

No dispatcher probe was authorised, so this is a source-only audit. The one runtime evaluation performed was a pure schema export: `bun -e` importing `src/farmbench/tools/registry.ts#exportToolSchemas` and printing `manage_bees.inputSchema`. It invoked no tool, mutated no state and ran no test.

## Evidence classes

- **source-verified** - read from current source in this tree (authoritative).
- **committed-artifact** - repo docs, catalog JSON, README/CHANGELOG or tests read as dated evidence; not proof that today's source behaves identically.
- **runtime-probed** - actually executed. Only the pure schema export above; no dispatcher, test or model provider.
- **historical** - the previous report folder or CHANGELOG narrative; cannot establish current status.

## What was verified against current source

- The named prompt symbols all resolve in the current tree: `manageApiaryContracts` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts`), `exportToolSchemas` (`src/farmbench/tools/registry.ts`), `pollinationOffers` (module-private), `activePollinationContractColonyIds` (`src/farmbench/engine/bees.ts`), `CALIBRATED_APIARY`/`calibratedPollinationFeeCentsPerHive` (`src/farmbench/engine/calibrated-livestock.ts`), `buyerChannelGate` (`src/farmbench/engine/apiary-quality.ts`), `COUNTERPARTY` (`src/farmbench/engine/reputation.ts`), `buildObservation` (`src/farmbench/engine/observe.ts`), `runTick` (`src/farmbench/engine/tick.ts`), `postLedgerEntry` (`src/farmbench/engine/ledger.ts`), `scoreFarmRun` (`src/farmbench/engine/scoring.ts`), `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).
- `Willow Creek Apiary` is `neighbour-apiary`, kind `beekeeper`, 0.6 km west, standing 50, sensitive crop true (`src/farmbench/catalog/data/community/neighbours.json:29-38`).
- `manage_bees` is one registration at order 82, domain `apiary`, phase `M/A/E`, with no availability predicate (`src/farmbench/tools/livestock/apiary.ts:40-52`).
- Contract actions are dispatched by `invokeApiaryTool` to `manageApiaryContracts` (`src/farmbench/tools/livestock/apiary.ts:13-31`).
- The apiary tick system runs after agronomy in the canonical order and settles contracts on `endDay` Night (`src/farmbench/engine/tick.ts:26-43`; `src/farmbench/engine/bees.ts:1703-1951`).
- Invariants cover contracts and seams (`src/farmbench/engine/state/invariants.ts:165`; `src/farmbench/engine/state/invariants-foundation.ts:42`; `src/farmbench/engine/state/invariants-livestock.ts:763-868`).

## What was not run

- `bun test` - forbidden by the operator.
- The full check chain (`bun run check`) - forbidden.
- A live model provider or dispatcher probe - forbidden.
- A fixed-seed 365-day run - not executed, so terminal state, harness faults and money minting are **not re-probed**.
- Any modification of source, tests, catalogs, configuration or `lat.md/` - none was made.

## Prior report handling

The previous folder was from an earlier pass and recorded ruleset `standard`, which does not match the current single `realism_v1` configuration. It cannot establish current status and has been overwritten. Its one preserved finding id is `BEE-A1` (offers not exported), which still reproduces in current source. Per the prompt's post-remediation notes, no stale finding is treated as resolved unless current source shows it; the current source was re-derived independently instead.

## Verification arithmetic

- Accepted field offer risk is always `projected bloom from <stage>`: accept rejects `observationOnly` and same-year `startDay <= today` (`registry-apiary-contracts.ts:399-413`); a flowering stand gives `startDay = today - 7` (`:100-102`); `endDay` is never before today (`:103-108`). `pollinationSettlementRiskFactor` maps the prefix to 0.85 (`src/farmbench/engine/bees.ts:466-474`).
- Maximum delivered fee factor is `<= 0.85`: `(1 - feeDockShare) x forageScale x coverage x settlementRiskFactor` with each term `<= 1` and risk `0.85` (`src/farmbench/engine/bees.ts:1783-1787`).
- `settlementCents` can be below the retained deposit because the final leg is floored at zero (`:1815-1818`) while the persisted figure is the unfloored delivery formula (`:1844-1876`).

## Totals

Critical 1 - High 6 - Medium 13 - Low 8 = 28 findings. Overall verdict: **Partially functional**; technical support: **Partially functional**; economic: **Not established**.
