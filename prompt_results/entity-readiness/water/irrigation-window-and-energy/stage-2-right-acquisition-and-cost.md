# Stage 2 — Right acquisition and cost (irrigation window)

Verdict: **Partially functional** [source-verified].

- Right price is handler-derived, expiry set, cash posted once; caller overrides refused/echoed.
- **Gap WATER-B (Medium)**: re-purchase resets `usedMl`.
- **Gap WATER-A (High)**: free default right/well bypasses purchase.
- Trace: `water-rights.ts#acquireWaterRight`, `#ensureFieldWater`.
