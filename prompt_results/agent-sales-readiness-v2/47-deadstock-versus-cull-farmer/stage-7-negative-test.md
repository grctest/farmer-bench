# Stage 7 — Negative test

Real dead ids are rejected explicitly before a quote; bogus scoped ids on a herd with no individual table are silently ignored.

**Works `[SV]`.** Two layers reject deadstock: `saleGateForHerd` (`engine/livestock-cohorts.ts:1525-1534`) checks `isDeadAnimal` on scoped ids, and `livestockSaleGate` (`engine/livestock-sale-gate.ts:380-397`) checks all dead individuals; `sellLivestock` adds a third check at `registry-livestock.ts:2268-2289` returning `DEADSTOCK_NOT_SALEABLE` with `domainCode` and an explanatory reason. The `cull_livestock` outlet shares the gate (`animal-care.ts:899-901`), so both paths fail closed.

**Broken `[RP]`.** A seed-1 probe calling `manage_livestock action=sell herdId=H-001 head=1 animalIds=['DEAD-1']` returned `OK` with a 114c payout, not `ANIMAL_NOT_FOUND` or `DEADSTOCK_NOT_SALEABLE`. Cause: `registry-livestock.ts:2256-2267` only validates scoped ids when `herd.individuals` is non-empty; the opening `layer` herd has no individual table, so the bogus id is dropped. This is a silent ignore, not phantom revenue from a *real* dead animal, but it means the negative test is not explicit for herd-level state.

**Fix.** Reject unknown scoped ids unconditionally (or when no individual table exists), and derive deadstock status from herd-level death movements as a fallback.
