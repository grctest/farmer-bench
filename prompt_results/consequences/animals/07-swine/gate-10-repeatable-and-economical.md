# Gate 10 - Repeatable and economical

Prompt `07-swine` | Evidence: **source-verified** (economics are provisional catalog arithmetic) | No runtime probe.

## Trace tuple

- **Public tool/action**: second cycle = `buy_livestock` after the first herd leaves,
  `sell`/`send_to_processing`/`process_livestock` to terminal head, then buy again.
- **Schema**: see gate 1.
- **Availability**: livestock domain persists as long as any herd exists; `buy_livestock` is
  always available in M/A/E.
- **Handler/engine**: `registry-livestock-sales.ts#buyLivestock` (`allocateHerdId`,
  `herdIdHighWater`), `livestock-value.ts#removeHeadAndValue`,
  `livestock-movements.ts#appendHerdMovement`.
- **Scheduler/Night caller**: same tick every day.
- **Persisted state**: new herd id above the high-water mark, fresh `HerdState`, retained
  `processorSlotLedger`/reputation/genetics.
- **Observation**: `get_herd_status` for the new id; old id never reused.
- **Recovery action**: none needed if the cycle completes; bankruptcy is the terminal failure.
- **Buyer/disposal gate**: sale gate on the new herd (fresh purchase movement -> arrival
  standstill -> certificate requirement).
- **Ledger/NAV settlement**: purchase debits `livestock` and credits cash; terminal sale clears
  the herd book value.

## Repeatability

Source-verified: herd ids come from `allocateHerdId` over live ids, genetics herd ids and the
persisted `herdIdHighWater`, and `assertLivestock` fails closed if a live herd id sits below the
high-water mark. A sold-out swine herd can therefore be replaced by a new cycle without id
collision. A zero-head herd left by `sellLivestock` is restocked in place by `buyLivestock`
(`existingIndex >= 0` path) rather than duplicated. Guard paths refuse before mutation
(`headCount > herd.head` -> INSUFFICIENT_INVENTORY; no herd -> UNKNOWN_HERD/UNKNOWN_ID).
No harness fault was found in the source paths.

Runtime repeatability is **not verified** (no probe authorized).

## Economics (source-derived, provisional catalog values in cents)

| Leg | Value | Source |
|---|---|---|
| Purchase per head | 30,000 | `animals.json` swine `purchase_price_cents_per_head` |
| Starter feed 3 days (100 head) | ~22,500 | `daily_feed_kg_per_head` 2.5 x 3 x 100 x nominal 30 c/kg |
| Live/cull per head, unweighed | 13,200 | `DEFAULT_CULL_WEIGHT_KG.swine` 100 x 165 c/kg x condition 0.8 |
| Live/cull per head, weighed 146 kg | ~19,300 | `weightAtAgeKg('swine',180)` x 165 x 0.8 |
| Processor pork per head | ~17,900 | 322 lb x 0.74 dressing x 75 c/lb, grade A |
| Piglet per head | 5,000 | `livestock.json` piglet base price |
| Piglets per farrow | 10 | `REPRODUCTION_CURVES.sow.litterSize` |

A buy-finish-sell cycle realizes roughly 13,000-19,000 c per head against a 30,000 c book value:
NAV falls by the difference on every exit. Farrowing adds ~50,000 c of piglet value per
160-day sow cycle, and manure adds field nutrient value, neither of which closes the gap at the
published prices. Feed conversion 3 and 2.5 kg/head/day mean the feed bill alone is large
relative to the pork anchor. This is an economic-viability finding, not a settlement fault: the
ledger stays balanced.

## Gate verdict

**PARTIAL.** Repeatability is structurally supported (ids, guards, restock) but not
runtime-verified; economic viability for the standard buy-finish-sell path is negative under
the committed provisional prices. Support cost (labour, vet, handling, compliance) is separate
and only worsens the margin.
