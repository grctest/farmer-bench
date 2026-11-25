# Stage 5 — Health and breeding

## Intent

`lat.md/livestock-systems.md#Disease-and-health`, `#Welfare-and-husbandry`, `#Herd-work-days`, and `lat.md/compliance-trade.md#Food-safety` require vaccination/treatment, withdrawal enforcement, parasite handling, herd work, and a guarantee that treated birds cannot be sold early. Poultry reproduction uses the hatchery rather than the ruminant breeding UI.

## Surface trace

- Treatment is dispatched through `manageLivestockHusbandry.treatLivestock` in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:923-1117`.
- Sale/processing gates converge on `src/farmbench/engine/livestock-sale-gate.ts:121-197`.
- Parasite actions are in `src/farmbench/tools/livestock/registry-livestock-parasites.ts:26-365`.
- Herd-work sessions are in `src/farmbench/engine/herd-work.ts:140-411` and `src/farmbench/tools/registry/herd-work.ts:78-192`.
- Shop parts/repairs are in `src/farmbench/engine/shop.ts:123-369` and `src/farmbench/tools/registry/shop.ts:22-105`.

## What works — runtime-probed

- `manage_livestock treat` with `antibiotic` recorded a 48-tick withdrawal.
- `sell_product`, `send_to_processing`, and `process_livestock` all returned `WITHDRAWAL_BLOCKED` with 48 ticks remaining on the treated flock.
- `manage_livestock breed` correctly rejects layers/broilers and points to the hatchery model (`registry-livestock-husbandry.ts:212-232`).
- Existing health, processing, sale-gate, and W1/W4 tests pass.

## Broken or misleading

### CF-38 — parasite drench bypasses species licensing

`handleParasiteActions.drench` defaults to `wormer`, charges 1,500¢, and records a 48-tick treatment without consulting `TREATMENT_PRODUCT_RULES` (`registry-livestock-parasites.ts:103-182`). The rule table does not license `wormer` for layers/broilers (`src/farmbench/engine/livestock-husbandry.ts:684-690`).

**Runtime-probed.** `manage_livestock action:'drench'` on a layer flock returned `RESISTANCE_RISK` and applied a withdrawal, while the authoritative `action:'treat', product:'wormer'` returned `PRODUCT_SPECIES_MISMATCH`. The same unsafe product is accepted or rejected depending on which dispatcher branch the agent chooses.

### CF-34 — eggs produced during withdrawal can be sold later

`collectLivestock` applies withdrawal blocks only to milk (`registry-livestock.ts:687-703`), not eggs. Product sale checks the **current** matching-herd withdrawal (`registry-livestock-sales.ts:361-373`), not the collection time stamped on the lot. Eggs laid during treatment can therefore accrue, wait out the withdrawal, and then be sold as clean.

This does not allow an early sale, but it defeats the purpose of the egg withdrawal window.

### Herd-work and shop are only partially relevant

- `manage_herd_work` exposes weigh/trim/drench sessions. Weighing can support broiler sale decisions; trim is not a poultry operation.
- `runDrenchDecision` also applies a fixed 56-tick withdrawal and does not use the treatment species rules (`herd-work.ts:310-410`).
- `manage_shop` repairs machines and infrastructure; it has no poultry-health or incubator-parts model. The prompt's shop/parts item is not a chicken-farm blocker unless the agent chooses machinery-dependent operations.
- The advertised parasite actions are absent from the `manage_livestock` description (`tools/livestock/livestock.ts:16-18`), so a correct agent is unlikely to discover the bypass without source knowledge.

## Exact fixes

1. Route parasite and herd-work drench actions through `assessTreatmentPrecision` or a shared species gate; reject `wormer` for poultry and publish a poultry-appropriate product.
2. Block or dump egg collection while a matching herd is in withdrawal. Stamp every egg lot with `holdUntilTick` / source treatment and enforce that hold at sale even after the herd clock clears.
3. Add poultry-specific health actions and incubator/brooder parts only if they are intended scope; otherwise mark shop and trim as not applicable in the tool descriptions.

## Verdict

**Exposed: yes. Reachable: yes. Functional: partial.** The main withdrawal gate is strong and runtime-confirmed, but alternate parasite paths bypass it and egg-lot provenance does not preserve withdrawal safety.
