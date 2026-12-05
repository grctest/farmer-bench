# Stage 6 — Survival accounting

Verdict: **Partially functional** (source-verified). Births, fed/missed counts,
Night neonatal/dam-disease mortality, movement records, and withdrawal/
deadstock sale gates consume persisted truth once; tool-path births do not
stamp `valueCents`, and copper/assist anomalies (stages 4–5) leak into counts.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| Births (tick / parturition / assist) | engine + husbandry actions | stage 5 handlers | head ±, `recordHerdBirth`, birth/death movement (cap 256, earliest purchase retained) | `advanceHerdForTick` births | `colostrum.newborns`, `newbornHead`, movements | herd rows, movement pages | none for birth itself | `livestock-tick.ts:1798-1822`; `registry-livestock-husbandry.ts:1524-1531,874-890`; `engine/livestock-movements.ts#appendHerdMovement` (lat) | Partial |
| Neonatal mortality legs | engine internal | `finalizeHerdTick` inputs | `neonatalMortality = share×(1−cover)×0.02`; dam-disease leg `sev×share×(1−cover)×0.02` | Night only (`night` guards) | head via `settleMortality` + death movement | `HERD_ATTRITION`/disease notices (tick) | realized-loss notices only; value write-down in herd state | `engine/livestock-tick-helpers.ts:307-311`; `engine/livestock-tick.ts:1241-1255` | Partial — bounded leg |
| Sale eligibility to weaning | shared outlets | `livestockSaleGate`, `checkLivestockSaleAllowed`, deadstock check | refusal zero-payable; live sale removes head/value once | n/a | treatments, individuals, `weanedHead` | gate codes + enabling tools | proceeds posted by outlet handlers | `engine/livestock-sale-gate.ts:608-625,421-437`; `engine/livestock-health.ts:199-243` | Pass (source) |
| Invariants | tick/state checks | `assertLivestock` colostrum bounds; `assertExpansionState` | throw on negative/non-integer counts, cap violations | every tick (`runTick` chain) | — | — | — | `engine/state/invariants-livestock.ts:78-95`; `engine/state/invariants.ts#assertStateInvariants` | Pass (bounds only) |

## Trace

- Cover arithmetic (`colostrumMortalityInputs:372-387`): closed window or no
  newborns → `{cover:1, share:0}` (no leg); open → `cover=fed/newborns`
  clamped [0,1], `share=newborns/head` clamped. Both Night legs multiply by
  `0.02`: maximum neonatal mortality rate from missed colostrum is
  `share×0.02` per Night while the window is open (≤3 day-ordinals). Timely
  feeding therefore has a **real but small** survival effect (source
  arithmetic; runtime outcome not probed).
- `settleMortality` (helpers, lat `livestock#Herds`) settles integer head
  loss + mortality debt; tick appends one `death` movement for the night’s
  aggregate loss (tick:1785-1796) — see 69 audit for the batching consequence
  on disposal pairing (cross-ref DS-G1).
- Head/value: manual birth paths increase `head` without touching
  `valueCents` (parturition:1510-1522, assist:855-861); copper path reduces
  value pro-rata (stage 4). `livestockNavValueCents` reads bounded
  `herd.valueCents` (zone-observability:306-314, grep-verified). Whether the
  Night finalize revalues newborn head was **not** traced to a symbol in this
  audit — recorded as unverified, not as a defect claim.
- Weaning/sale: CN-F confirmed — gate publishes `weanedHead`/
  `weanedHeadPremiumCents`/`navCents` (sale-gate:421-433) and dead individuals
  block with `DEADSTOCK_NOT_SALEABLE` (608-625); withdrawal blocks whole-herd
  or scoped ids via `checkLivestockSaleAllowed`. Newborns inside a copper or
  complication withdrawal therefore cannot be laundered through weaning
  (source-verified gate order: clinical → withdrawal → deadstock → cert → maturity).
- Counts integrity leaks from stage 2 (repeat calls), stage 5 (lost calf in
  `newborns`), stage 3 same-day second birth — fed/missed are bounded
  non-negative integers (invariant passes) but not semantically exact.

## Gates

Executed ✓. Effective: Partial (leg exists, counts drift at edges).
Settled: Partial (birth value step unverified). Durable ✓ (movements persist;
second cycle resets via `recordHerdBirth`/`resetColostrumForYear`, CN-A).
