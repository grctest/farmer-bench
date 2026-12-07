# Stage 6 — Weaning and sale gates

Age/weigh the newborn to a saleable state, then exercise every outlet.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `manage_livestock action=wean` / `wean_calves` (registry-livestock-followups.ts:1545-1546), `manage_livestock action=sell` (registry-livestock.ts:2599), `sell_product` (registry-livestock-sales.ts:401), `send_to_processing` (markets/animal-care). |
| Reachable | Weaning needs `weanEligibility` (age/weight from `daysSinceBirth` + `weightAtAgeKg`); sales need owned, live head. |
| Executed | `weanFollowup` (registry-livestock-followups.ts:1414) recomputes age from herd state and reports caller `daysSinceBirth`/`weightKg` as ignored (line 1424). |
| Effective | Every outlet calls the authoritative `livestockSaleGate` (engine/livestock-sale-gate.ts:405): animal-care.ts:1293, markets.ts:1419, registry-livestock.ts:2599, registry-livestock-sales.ts:363 & 1257, registry-livestock-depth.ts:283 & 517. |
| Observable/recoverable | Gate blocks are returned before cash posts; `weanedCalfProductId` and premium are reported (registry-livestock-sales.ts:387-389). |
| Settled/durable | Sale removes herd value once and posts balanced cash; weaned premium tracked on the lot (registry-livestock-sales.ts:1163-1213). |
| Repeatable/economical | Repeated weaning is bounded by `weanedHead` already recorded (registry-livestock-followups.ts:1473-1488). |

## Per-stage trace

- **Tool/schema:** `manage_livestock {action:'wean'|'sell'}`, `sell_product`, `send_to_processing`.
- **Handler:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups`,
  `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`,
  `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
  `src/farmbench/tools/registry/markets.ts#marketsToolEntries`.
- **Engine mutation:** `weanedHead`, `weanedPremiumCents`, herd head/value, cash.
- **Scheduler/Night caller:** processing Night passes for `send_to_processing`.
- **Persisted state/invariants:** herd state, inventory lots, ledger.
- **Observation/alert:** sale-block readouts.
- **Ledger/NAV:** balanced cash posting once per sale; `weanedHerdNavCents` in scoring.
- **Source symbol:** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`,
  `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`,
  `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
- **Evidence class:** source-verified.

## Notes

The prompt's caution "do not assume a public wean action exists" is resolved:
a public wean followup does exist and refuses caller-declared age/weight as
minting levers. All five sale/processing outlets route through the same gate
(source-verified by grep).
