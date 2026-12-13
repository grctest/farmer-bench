# Stage 6 - Cross-collection check

Compare all twelve collections plus machine/operator ids for collisions after re-buy.

## What works

- The hub checks within-list uniqueness for the primary entity lists (`invariants.ts:1261-1348`), including the machine list, herd list, inventory lots, notices, scheduled items and work orders, plus bound machine/attachment/operator ids.
- Prefix discipline makes accidental cross-kind collisions unlikely for the canonical branded ids: `F-`, `M-`, `W-`, `H-`, `WO-` etc. cannot collide by construction (`ids.ts:6-19`, `parseId` `:95-107`).

## What is broken

- `I-04` (Medium): the sweep is not cross-collection and not complete. It checks each list separately, so the same string in two different collections passes. It also omits documented global namespaces: market contracts (`C`), insurance policies (`POL`), documents (`DOC`) and implements/attachments as entities. Insurance policy ids are minted from array length - `POL-${(policies?.length ?? 0) + 1}` (`insurance.ts:352`) - with only an `ALREADY_FILED` check against current policies; unique only because policies are never removed from the array. Zone ids are per-field (`Z-01`, `field-zones.ts:357`) and intentionally scoped, so a global check must not naively flag them.
- `I-03` (Medium): many ids are minted from `array.length + 1` (examples verified: `markets.ts:398` `SCHED-${scheduled.length + 1}`, `postharvest.ts:374`, `soil-amendments.ts:309,464`, `imagery.ts:200`, `value-added-processing.ts:666`, `manure.ts:658`, `operations.ts:298`). When settlement removes an item, the length can equal an existing higher id and the next mint duplicates it. For `scheduled`/`notices` the hub rejects the legitimate call; for lists outside the sweep it would be silent.

## Exact fix

Add a cross-collection uniqueness pass over all global id namespaces (contracts, policies, documents, attachments, herds, machines, parcels, workers, ...) while excluding intentionally scoped ids (zones per field, equipment loans per machine). Replace `length + 1` minting with `nextSequenceAfter(prefix, taken, highWater)` or `uniquePrefixedId`.

## Verdict

Partially functional: single-list uniqueness holds; cross-collection uniqueness is neither checked nor guaranteed.
