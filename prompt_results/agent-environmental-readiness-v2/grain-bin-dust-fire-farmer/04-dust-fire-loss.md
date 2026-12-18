# Stage 4 — Dust-fire loss

Question: does a fire truly destroy or smoke-damage grain?

## What works

- **source-verified** `bin-entry.ts#recordBinEntry` (lines 344-441) records the entry, then, only when the entry was allowed and the risk index exceeds 60, computes a 2% quantity loss (`BIN_DUST_FIRE_QUANTITY_LOSS_SHARE`) and a value loss of 10% of lot value plus the destroyed bushels' book value, posts a balanced `losses`/`inventory` ledger entry, lowers lot quantity/value with a lot cap, stamps `smoke_damaged` and files a `BIN_DUST_FIRE_LOSS` notice.
- **source-verified** a seeded Night ignition now exists independently of entry: `infrastructure-assets.ts#applyStorageNightTail` (lines 3371-3381) calls `applyStorageExplosion` (lines 2276-2462) for any resident structure whose dust load is at/above refusal, drawing on the `events` stream (lines 2304-2310). An explosion damages condition, destroys a dust-scaled share of each resident lot, stamps `smoke_damaged`, posts a lot-loss entry and a 25,000-cent liability, and records a safety incident. It runs in the Night phase via `runNightAutomations` (`automation.ts:547-556`, `scheduler/index.ts:2309`).
- **source-verified** a bale-combustion spread also settles at Night with condition damage and liability (`infrastructure-assets.ts:2865-3018`).
- **source-verified** both loss paths are bounded by the lot's own quantity/value.

## Gaps

- **The prompt's "no seeded Night dust-fire event" caveat is stale**: the explosion above exists. But it keys on a different dust index than the entry loss (M5), and it is not the `recordBinEntry` path.
- **No reachable dust cleanup and no dust refusal at entry.** The sweep stamp that would credit dust load is only written by the uncalled `cleanStorageStructure`; notices point at `repair_infrastructure_asset`, which does not clear dust. See H2.
- Loss share is flat above the threshold. See L1.
- No once key on the entry loss, so a replay burns again. See L5.
- An explosion leaves lot moisture (and therefore dust) unchanged, and zero-quantity lots still count toward dust, so a structure can explode repeatedly. See H2.

## Fix

- Wire the cleanup action into `manage_storage`, call `authorizeStorageEntry` at entry, and point notices at the real recovery.
- Scale the entry loss share with `(risk − 60)/40` and key the ledger post by entry id.
