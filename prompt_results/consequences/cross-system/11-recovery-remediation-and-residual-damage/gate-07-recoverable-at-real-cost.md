# Gate 7 — Recoverable at real cost

Every remedy is reachable, bounded and charged once; none restores full value free or erases history. Evidence class: **source-verified**.

| Remedy | Charge | Once-only | Full-value restore? |
|---|---|---|---|
| Treat herd | vet cost; withdrawal time | treatment id per herd/tick | no: cures only the condition, withdrawal blocks sale |
| Clean sprayer | 4,000 c + labour/water | per-machine record | no: other machines keep their debit |
| Legal rinsate | 1,500 c | per machine per day id | no: record kept |
| Repair machine | parts + labour | `repairLedgerOnceKey` + pending guard | **fails at low condition** (F11-01): quote collapses to 1 cent while condition is restored |
| Shop job | full-basis quote + part + bay hours | job `complete` flag | no: bounded 20 points |
| Dry grain | fuel + fee | `dryerBatchOnceKey` | no: grade history kept |
| Replant | seed + operations | order id | no: missed window/history remain |
| Cull / remove block | fees; salvage tracks NAV | movement/removal record | no: value removed proportionally once |
| Dispose dead stock | 400–1,800 c | one care task per carcass | no: method factors only |
| Residue disposal | 2,500–50,000 c | lot once key | no: lot removed, no cash |
| Insurance appeal | documents | outcome enum | capped indemnity only |

The once-only mechanisms were verified by reading the call sites (repair 126-135/319-332; shop `completeRepairJob`; drying once key; disposal once keys; `preventedPlantingPaidKey`).

## Verdict

Gate 7 does **not** fully pass because of F11-01: at low condition, the direct repair restores a large share of value for the published one-cent floor.
