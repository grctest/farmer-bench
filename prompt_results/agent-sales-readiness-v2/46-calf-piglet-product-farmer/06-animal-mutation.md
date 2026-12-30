# 06 — Animal mutation

## Scope

Does the sale remove the correct animals from the correct species cohort?

## Source trace

Young stock is removed in **two steps**, and both are real mutations:

1. `manage_livestock action=wean` → `weanFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1498`) does **not** remove head; it only raises `herd.weanedHead` (capped at `herd.head - previouslyWeanedHead`) and reports the premium. No cash moves.
2. `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:1188`) calls `removeHead` (line ~1465), which:
   - decrements `herd.head` and writes the herd's carrying value out of `livestock`,
   - retires individual animals via `status: 'sold'` / `status: 'processed'`,
   - transfers the value into a new `InventoryLotState` at `lotId = PROC-<herdId>-<year>-<day>-<seq>`,
   - carries `weanedPremiumCents` on the lot for the weaned head only,
   - stamps a herd movement record.
   The herd record disappears when remaining head reaches 0 (`herd.head <= 0` filter in `removeHead`).
3. `sell_product` consumes the lot, not the herd: `sellLivestockProduct` has an explicit guard at line 1479 that rejects caller-supplied `head` / `headCount` for any non-cull product (`live head can only be removed when selling the matching cull product`) and reports them as `ignoredArgs`.

`speciesForLivestockProduct` and `speciesIdsForLivestockProduct` ensure the welfare/herd gates read the same species that was removed.

## Runtime evidence (`fixture-probed`, seed 1)

`probes/probe-loop.ts` (herds injected at `daysSinceBirth 200` / `30`, then public tools):

- `manage_livestock { action: 'wean', herdId: 'H-BEEF', headCount: 6 }` → `OK`, `weanedHead: 6`, `premiumCents: 30000`.
- `manage_livestock { action: 'wean', herdId: 'H-SWINE', headCount: 10 }` → `OK`, `weanedHead: 10`, `premiumCents: 1400`.
- `process_livestock { herdId: 'H-BEEF', headCount: 6 }` → `OK`, `remainingHead: 0`; lot `PROC-H-BEEF-0-1-2` carries `quantity: 6, unit: 'head', grade: 'A', weanedPremiumCents: 30000`.
- `process_livestock { herdId: 'H-SWINE', headCount: 10 }` → `OK`, `remainingHead: 0`; lot `PROC-H-SWINE-0-1-3` carries `quantity: 10, unit: 'head', grade: 'A', weanedPremiumCents: 1400`.
- After both calls, `state.livestock` contains only the original layer herd `H-001`; the beef and swine cohorts are gone.
- `sell_product` then reports `ignoredArgs: ['head','headCount']` and leaves the herd list unchanged.

## What works

- The right species cohort is consumed; no other herd is touched.
- Head counts, lot quantities and weaned premiums agree across herd → lot → sale.
- The `head` guard on `sellLivestockProduct` prevents double-removal at the sale step.

## What is broken or missing for an AI agent

- **F-03 (Medium): after processing, the herd record is gone and the only remaining trace is an inventory lot.** Without `weanedHead` / `saleProductId` in `get_herd_status`, an agent that processes before checking the lot can lose track of which lot corresponds to which species. The sale result does return `lotLineage` with `sourceHerdIds`, which mitigates this after the fact.
- **No partial-read road map:** if an agent weans 6 and then processes 6, `weanedHead` is left on the herd only if head remains; if `head` reaches 0 the field disappears with the herd. That is correct but not surfaced.

## Fix

- When `removeHead` removes the last head, retain the retirement record in the herd movement history (`get_livestock_movements` already exposes it) and reference the new lot id in the movement note so the herd→lot link survives the herd deletion.
- Surface `weanedHead` and `weanedSaleProductId` per herd before processing (F-03).

## Status

- Evidence class: `source-verified` + `fixture-probed`
- Outcome: **pass** — correct animals removed from the correct species cohort.
