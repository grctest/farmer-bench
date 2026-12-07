# Gate 9 — Settled and durable

Verdict: **Partially verified**.

Clamp protection posts one balanced `storage`/`cash` entry (`src/farmbench/tools/registry/storage.ts:188-191`), guarded by an already-protected precondition (`:173`). Root-store funding posts once through `fundRootStore` (`engine/storage-logistics.ts:228`). NAV is `computeNav` (`engine/scoring.ts:777`).

Dual-hook/replay idempotency for specialist harvest completion was not traced; no double-post is proven or disproven.
