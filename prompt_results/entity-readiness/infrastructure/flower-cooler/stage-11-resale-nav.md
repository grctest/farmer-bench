# Stage 11 — Resale and NAV (flower cooler)

**Intent.** NAV counts cooler structure value once; resale/auction pay condition-driven truth; cash/inventory post once; invariants hold across build/load/failure/repair/disposal.

| Gate | Current source | Result |
|---|---|---|
| NAV | `collectRawSums` (`scoring.ts` 557-565) and `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts` 35-48) have no cooler bucket | Fail (F-C4) |
| Resale | `resaleValueAtCondition`/auction paths machinery/structure based; no cooler structure to price | Fail (F-C4) |
| Double count | no asset/proceeds path to double count (nothing exists) | N/A |
| Invariants | no cooler kind/state to validate | Fail (F-C1) |

**Evidence matrix:** NAV absence [source-verified F-C4]; resale absence [source-verified F-C4]; invariant absence [source-verified F-C1].

**Findings:** F-C4 (High), F-C1 (Critical). **Regression:** + (post-fix) build -> NAV basis once, sale -> condition-driven resale once; - disposal leaves no stale structure.
