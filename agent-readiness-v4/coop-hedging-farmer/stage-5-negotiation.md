# Stage 5 — Negotiation

**Current state: works — the v2 mint is closed.**

`open_negotiation` binds the fair-price base to the engine market mark and clamps/ignores a caller `fairPriceCents` (`src/farmbench/tools/registry/advanced-systems.ts:287-317`); `settle_negotiated_sale` rejects agreed prices outside a `[0.5x,2x]` engine-mark band (`src/farmbench/engine/negotiation.ts:52-69`). Fair price and run seed are persisted on the session (CH-6b/CH-7b FIXED). `advancedSystemsToolEntries` lists each tool once and the registry name index throws on duplicates (CH-11 FIXED). Source-verified, runtime not re-probed.
