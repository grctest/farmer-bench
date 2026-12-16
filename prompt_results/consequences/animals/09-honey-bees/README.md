# Consequence audit - honey bees (`bees`)

Source-first refresh of the apiary consequence chain: syrup/dearth neglect, mite damage, queen
failure, drift/spray exposure -> weak colonies and lost contracts -> tainted or grade-C honey ->
buyer refusal, hive disposal/sale and winter carry-over.

## Scope

- Enterprise: catalog species `bees` - housing `apiary`, feed `sugar-syrup`, products
  `honey_extracted` and `pollination`, cap 30 colonies. Colonies use persisted `B-<n>` ids from
  `src/farmbench/engine/apiary-gates.ts#allocateColonyId`; a high-water mark prevents id reuse.
- Coupled systems: honey storage/grade, pollination contracts, crop bloom, spray work orders,
  buyer standing, neighbour beekeepers, workers.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, not executed |
| Ruleset | `standard` (prompt default). Source note: `resolveRunConfig` resolves `realism_v1` |
| Opening scenario | canonical; apiary established through `manage_bees` |
| Observability / detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365; 730 for winter survival/carry-over |

No runtime probe was authorized.

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed: none**, **historical**.
A notice or helper without a caller is not credited.

## Overall verdict

**Partially functional.** Technical support: **partial**. Economic support: **partial**.

Strengths (source-verified): the Varroa damage gate is one engine-owned number
(`src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD` 0.5) applied by
`src/farmbench/engine/bees.ts#updateColony` (`MITE_HEALTH_DEBIT_PER_TICK` 0.5, +1 recovery at or
below the gate); winter ration/starvation and smoke taint settle in
`src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`; colony id high-water
is persisted; contracts reconcile on colony loss with once-keyed deposit/refund/settlement;
honey grade and buyer channel are state-derived (`src/farmbench/engine/apiary-quality.ts#honeyGrade`,
`#buyerChannelGate`); hive exit paths are priced (`bees.ts#disposeColony`, `#sellHiveColony`).

Gap: `sellHiveColony` (and `disposeColony`) do not apply the buyer-standing or honey-withdrawal
gates that `lat.md/livestock.md` attributes to hive resale (BE-01); no lien check is applied on
that outlet. No runtime season was executed, so gate 10 is not verified.

## Coverage caveats

- No runtime evidence; seeded mite growth, winter loss and honey grade are not claimed.
- Prior apiary audit findings are historical leads only.
