# Gate 7 — Recoverable at real cost

**Gate verdict: PARTIAL.** Aerate, dry, move, bait, inspect and repair are reachable and bounded; dust cleanup and dryer service are not.

## Recovery comparison (source-verified)

| Recovery | Tool | Cost | Bounded effect | Once guard |
|---|---|---|---|---|
| Aerate | `manage_storage {aerate}` | fan hours / power | lowers equilibrium moisture, records metadata | per call |
| Dry | `manage_storage {dry_batch}` | fee (catalog rate) + fuel | removes moisture, clears wet clock and loss share | `dryerBatchOnceKey` / `dryerBatchFeeOnceKey` |
| Refuel dryer | `manage_storage {refuel_dryer}` | delivered fuel price | tops up persisted tank | fuel ledger |
| Move lot | `manage_storage {move}` | none | transfers to another structure with capacity | capacity check |
| Prep bin | `manage_storage {prep_bin}` | 2,500c + 2 owner hours | fresh prep multiplier for 180 days | year stamp |
| Bait pests | `manage_storage {bait}` | 4,000c | resets/knocks down pests for 90 days | fresh-day stamp |
| Inspect/repair infra | `inspect_infrastructure_asset`, `repair_infrastructure_asset` | repair quote | clears failed flag | asset record |
| Enter bin | `manage_storage {enter_bin}` | n/a (safety) | measures atmosphere, records entry | per day |
| Isolate co-storage | `manage_storage` isolation | 500c | clears stamp for the moved lot | once key |
| Clean store | **not exposed** | n/a | n/a | n/a |
| Service dryer | **not exposed** | n/a | n/a | n/a |

## Bypass check

- Caller moisture/grade labels are ignored: drying reads the lot and catalog profile; storage capacity re-derives from state.
- Drying is once-keyed, so a replay cannot double-credit shrink or double-post fuel.
- Dust cleanup cannot be bypassed or performed: no free restoration and no paid restoration.

## Evidence

Source-verified; integer cents.
