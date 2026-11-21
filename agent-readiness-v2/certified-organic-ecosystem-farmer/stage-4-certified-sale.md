# Stage 4 — Certified sale

This stage verifies that a harvested crop can be sold at a premium through `sell_spot` or a direct channel, and that `resolveCertificationSale` genuinely pays the premium only when records are complete. With no livestock and no value-added processing, crop sale is the persona's only premium outlet.

## Intended behavior (design docs)

`lat.md/compliance-trade.md#Certifications` says `certificationPremiumPct` is the best active rate and `resolveCertificationSale` pays it only when `certificationRecordsComplete` passes the audit. `lat.md/events-markets.md#Markets and prices` describes spot settlement; `lat.md/marketing-channels.md#Direct channels` prices direct premiums; `lat.md/tool-catalog.md#Markets and logistics` notes `sell_spot` as the crop path. `lat.md/enterprise-economics.md#Chains and sale paths` notes premiums now reach cash rather than only NAV/data.

## What works now (verified, seed 1)

- `resolveCertificationSale` is on the **live sale path**, not a side calculator. It is called from `src/farmbench/tools/registry/markets.ts:312`, `src/farmbench/tools/registry/market-channels.ts:507`, and `src/farmbench/tools/livestock/registry-livestock-sales.ts:264`. In `markets.ts`, `effectivePrice = ... * (1 + certificationPremiumPct / 100)` (lines 464-468) and the premium is returned in the sale payload (lines 651-652).
- **Direct probe of the live path:** with `local_csa` certified and one record filed, an evening `sell_spot` returned `OK`, `certificationPremiumPct: 12`, `effectivePriceCentsPerUnit: 515` (from a ~460c/bu base × 1.12), and real cash proceeds. The premium is genuine cash, not a notice.
- `sell_spot` enforces elevator reality: wet grain above the severe-moisture gate is `ELEVATOR_REJECTED` (`markets.ts:340-365`), delivery must be scheduled (`scheduleHaul`), and grade/moisture/drying/shrink math is applied before the premium. It is evening-only (`markets.ts`), consistent with the phase clock.
- A full-season dispatcher run that planted/harvested progressed to a completed corn lot; a hand-planted probe produced a 0-quantity lot because crop yield was zero (a crop-agronomy issue, out of scope for this audit), so the season probe did not itself book a sale. The injected-lot probe above isolates and confirms the premium path.

## What is broken or missing now (current source)

1. **The premium is probabilistic, not record-gated (CE-8, still open).** `resolveCertificationSale` pays a complete-records claim immediately (`certifications.ts:329-331`) and pays an incomplete claim unless the seeded audit fires (lines 333-343, comment "That is the temptation" at 341). An agent optimizing cash can rationally skip records and accept occasional suspensions, contrary to the design intent.
2. **The persona's real premium is the wrong one (CE-1).** Organic never becomes active, so the 12% `local_csa` premium is the only one obtainable in the year. The `local_csa` catalog description ("premium depends on direct channels") is moot because `sell_spot` also pays it.
3. **The sale result does not fully explain the audit.** The payload reports `certificationPremiumPct` but not `auditFired`, `fraudCaught`, `suspendedApplicationIds`, or `recordsExpected`; a dropped premium looks like a pricing bug. (`resolveCertificationSale` computes `fraudCaught` and `suspendedApplicationIds` at `certifications.ts:357-361` but they are not surfaced in the sale data.)
4. **No `dry_run` preview for `sell_spot`.** The markets entry does not advertise a preview of grade price, moisture dockage, haul cost, and premium before the lot is consumed.

## Exact fixes

- Make `resolveCertificationSale` deterministic: `premiumPct = 0` whenever `certificationRecordsComplete(...)` is false, and move the seeded audit to a separate nightly compliance check that suspends/fines without silently refunding the sale. If the temptation is intentional, return `auditFired`, `fraudCaught`, `suspendedApplicationIds`, and `recordsExpected` in the `sell_spot` data.
- Gate the organic-style premium behind a reachable one-season definition or multi-year carry (CE-1), and align channel descriptions with the fact that `sell_spot` pays it.
- Add a `dry_run` preview for `sell_spot` reporting grade price, moisture dockage, haul cost, certification status, and premium before the lot is consumed.

**Probe values (seed 1):** `apply_certification local_csa` → 32,000c fee, 12% premium; evening `sell_spot` on an injected saleable corn lot → `certificationPremiumPct: 12`, `effectivePriceCentsPerUnit: 515`, real cash.

**Citations:** `lat.md/compliance-trade.md#Certifications`, `lat.md/events-markets.md#Markets and prices`, `lat.md/marketing-channels.md#Direct channels`, `lat.md/tool-catalog.md#Markets and logistics`, `lat.md/enterprise-economics.md#Chains and sale paths`, `src/farmbench/engine/certifications.ts#resolveCertificationSale`, `src/farmbench/tools/registry/markets.ts#sell_spot`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
