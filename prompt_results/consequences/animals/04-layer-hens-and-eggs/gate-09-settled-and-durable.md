# Gate 9 - Settled and durable

Prompt `04-layer-hens-and-eggs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Settlement**: egg dozens removed from lots and cash posted by `sell_product`; spent-hen head
  removed by processing/cull; indemnity and evasion fine post once; contamination disposal posts
  an integer-cent loss.
- **Once-only guards**: lot id per collection (`EGG-CHORE-<herd>-<year>-<day>`), collection stamps,
  disposal key, dispatcher idempotency.
- **Durability**: lots and flock state persist across snapshots and year rollover; NAV reads the
  same state.
- **Double-post checks**: duplicate collection hooks cannot credit twice; failed batch rolls back.

Result: **PASS**.
