# Stage 3 — Capacity in bunches and the entry gate (flower cooler)

**Intent.** A cooler accepts bunches only up to remaining bunch capacity, with a specific non-destructive refusal.

| Gate | Current source | Result |
|---|---|---|
| Handler | `holdFlowers` (storage.ts 1034-1131) validates lot identity/positive quantity and writes setpoints, returns OK; no capacity summation, no `OVER_CAPACITY`/`COOLER_FULL` code | Fail (F-C2) |
| Capacity unit | `FLOWER_SALE_UNIT` bunch is used for lot identity; no structure field counts bunches | Fail (F-C1/F-C2) |
| Anti-forgery | caller cannot override quantity (lot is state-owned), good | Pass |

**Evidence matrix:** holdFlowers body [source-verified F-C2]; no capacity field [source-verified F-C1]; lot-derived quantity [source-verified Pass].

**Findings:** F-C2 (High). **Regression:** + half-full cooler accepts only remaining bunches (post-fix); - over-capacity deposit refused, lot remains unheld.
