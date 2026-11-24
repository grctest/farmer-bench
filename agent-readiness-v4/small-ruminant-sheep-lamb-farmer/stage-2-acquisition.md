# Stage 2 — Acquisition (v4)

**Works.** `buy_livestock` exposes `species`/`head` in advertised schemas (F2 FIXED) and checks housing headroom (`src/farmbench/tools/livestock/registry-livestock-sales.ts:849-866`, F14 FIXED). The post-v3 adult-purchase birth-date fix (`src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate`) makes buying breeding-age ewes invariant-safe, and `adult`/`ageDays`/`daysSinceBirth` are accepted (F15). Feed/minerals via `order_input` no longer collide on notice ids (F1 FIXED).

**Broken.** A purchased herd starts with `feedReserveKg: 0` / `waterReserveL: 0` (`registry-livestock-sales.ts:1166`) and a 5.5% shortfall-mortality rate applied once per phase (N3). An ordered hay lot has a one-to-two-day delivery lag, by which time much of the flock may be dead. Source-verified, runtime not re-probed.

**Fix.** Seed a minimum reserve on purchase or gate the purchase on an assigned pasture/inventory lot with an `enablingTool:'manage_pasture'` hint.
