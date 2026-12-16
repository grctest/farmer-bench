# Gate 9 - Settled and durable

Prompt `06-sheep` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Settlement**: head/book value via `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`;
  wool lot `WOOL-<year>-<herd>` through `applyWoolClip` and product sale; feed/mineral/vet costs,
  disposal and cull sales through `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- **Once-only guards**: annual shear gate and lot-id check; treatment ids; dose stamp keys;
  disposal keys; dispatcher idempotency.
- **Durability**: herd, paddock and wool lots persist across snapshots and rollover; NAV reads the
  same state.
- **Double-post checks**: repeated `shear` cannot mint a second lot.

Result: **PASS**.
