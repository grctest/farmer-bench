# Stage 9 — When to sell or cull, and price by grade

**Verdict: Mostly functional.** Cull class is state-derived; sale gate is shared across outlets; price uses grade from persisted lots. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `cullClassForHerd` sheep → `lame_ewe` when condition≤2, health<75 or disease | `src/farmbench/engine/livestock-cohorts.ts:1383-1491` (sheep branch `:1468-1479`) | source-verified |
| Cull price curve `lame_ewe` 0.55× with lateness | `src/farmbench/engine/livestock-ration.ts:1228-1264` | source-verified |
| Unified sale gate across outlets | `src/farmbench/engine/livestock-sale-gate.ts:274`; callers `registry-livestock.ts:1265/:2090`, `registry-livestock-sales.ts:319`, `registry/animal-care.ts:1110`, `registry/markets.ts:1118` | source-verified |
| Grade/price not caller-controlled | `registry/markets.ts:1284-1287` records ignored `grade`/`gradeMultiplier` args | source-verified |
| Withdrawal/quarantine/standstill/deadstock codes | `livestock-cohorts.ts:1493-1639` | source-verified |

## Full trace

- **Public tool / exact schema.** `sell_livestock`, `send_to_processing` and market contract paths; seller-supplied `grade`/`gradeMultiplier` are explicitly ignored and recorded.
- **Registration / availability.** All sale outlets route through the same `livestockSaleGate`.
- **Handler / engine mutation.** Gate refuses `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL`/`QUARANTINE_BLOCK`/`STANDSTILL_BLOCK`/`DEADSTOCK_NOT_SALEABLE`; accepted sale removes head/lot and posts cash.
- **Scheduler/Night caller.** Sale is synchronous; Night settlement consumes persisted lots.
- **Persisted state + invariants.** Herd condition/health/disease and per-head withdrawal stamps drive eligibility; dead animals cannot be sold.
- **Observation / alert.** Rejection codes are specific and non-destructive; enabling tools published.
- **Ledger / NAV settlement.** Cash debited, `livestock_sales` credited once; inventory write-down on cull.
- **Exact source symbols.** `cullClassForHerd` `livestock-cohorts.ts:1383`; `livestockSaleGate` `livestock-sale-gate.ts:274`; `cullPriceCurve` `livestock-ration.ts:1228`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- "Sell lamb near 55 kg / FCR 5 / wean 25 kg": growth curve and wean gate live (`livestock-growth.ts:87-98`, `:250-303`); selling below wean weight is refused at wean gate.
- "180¢/lb lamb, 113¢/lb wool": wool 113 is live (`animal-enterprises.ts:24`); lamb price is catalog-derived per-lb in market paths, not a literal 180 constant — record as figure drift (SH-07, Low).
- Copper-withdrawal sale refusal is enforced at every outlet via the shared gate (stage 3/5).
