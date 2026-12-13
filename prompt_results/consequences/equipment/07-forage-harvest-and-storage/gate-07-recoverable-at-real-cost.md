# Gate 7 — Recoverable at real cost

**Gate verdict: PARTIAL.** Rake/re-bale, move storage, test, repair and custom hire are reachable; wet-bale drying, dust cleanup and fouling cleanout are not.

## Recovery comparison (source-verified)

| Recovery | Tool | Cost | Bounded effect | Once guard |
|---|---|---|---|---|
| Re-rake | `manage_forage` rake | order hours | +2 quality | per order |
| Re-bale | `manage_forage` bale | storage cost per kg | lot minted | lot sequence |
| Move storage | `manage_forage` move | destination cost | re-homes lot | capacity gate |
| Lab test | `manage_forage` test | 4,500c | RFV revaluation (0.6..1.2) | pending-test record |
| Sell | `sell_forage` | none | removes lot | sale posting |
| Supplemental feed | `manage_forage` budget + Night closure | purchased hay/silage | covers shortfall | notice id per year |
| Repair | `repair_machine` | quote | bounded gain | once-key |
| Custom hire | `hire_contractor` | pool rate | parallel capacity | booking window |
| Lay-up | `lay_up_machine` | 8,500c | protects from cold | year stamp |
| Dry wet bales | **no action** | n/a | n/a | n/a |
| Clean structure | **no action** | n/a | n/a | n/a |
| Clean implement | **no action** | n/a | n/a | n/a |

## Bypass check

- Caller grade/moisture labels are ignored: bale pricing reads the windrow and lot state; `sell_forage` reads the persisted lot and RFV.
- A wet bale cannot be relabeled dry to pass the sale block.
- A bale block requeues the order and reverses its posted costs, so a failed bale cannot book a phantom lot.
- Testing is once per pending record; a replay of the Night result does not double-revalue.

## Evidence

Source-verified; integer kg/cents.
