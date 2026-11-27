# Stage 6 — Pricing and reputation

**Stage verdict: Fully functional for price integrity; the economic *direction* defect is recorded separately as BP-03.** The per-hive fee is the calibrated band midpoint with a seeded ±10% bid, is not caller-supplied, and the stale catalog fee is not the consumer.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `feeCentsPerHive = max(1, round(7750 × bidFactor))` | source-verified | Band `{min:6500,max:9000}` midpoint 7750 at `calibrated-livestock.ts:293,328-334`; `Math.max(1, Math.round(... * bidFactor))` at `registry-apiary-contracts.ts:149-152` | PASS |
| `bidFactor = 0.9 + uniform×0.2` | source-verified | `registry-apiary-contracts.ts:145-148` (`uniform(seed,'apiary',yearIndex,'pollination-bid',0)`) | PASS |
| Live price is calibrated, not catalog `pollination_fee_cents_per_colony` 5000 | source-verified | `apiary.json:9` (5000) unused by contract path; import `registry-apiary-contracts.ts:9` | PASS |
| `calibratedPollinationFeeCentsPerHive` is the consumer | source-verified | `bees.ts:27` import; `registry-apiary-contracts.ts:151`; re-exported through `bees.ts:2-7` | PASS |
| Price cannot be caller-supplied | source-verified | No fee arg in `manageApiaryContracts`; generated schema admits only known keys (`input-schema-fallbacks.ts:462-463`); `REJECTED_PRICE_ARG_KEYS` filters price keys | PASS |
| Hive value 25,000¢ respected | source-verified | Catalog `apiary.json:10`; `createApiarySystem` value uses `rules.hive_value_cents` (`bees.ts:1198-1204`) | PASS |
| Standing 50 / `buyerChannelGate` cannot bypass posted fee | source-verified | `buyerChannelGate` (`apiary-quality.ts:813-843`) gates honey sales only; no caller/standing arg on accept | PASS |
| Fee posts to farm cash (buyer-side cost) | source-verified | `bees.ts:1423-1441` debits `cash` → cash increases | **FAIL (BP-03, High)** |

## Full trace

- **Public tool/action + exact schema.** `offers` returns `feeCentsPerHive`; `accept_contract` has no price argument. Schema generated at `tools/registry.ts:392-402`; validation at `dispatcher.ts:1169`.
- **Registration/availability predicate.** Stage 1.
- **Handler.** Fee computed inside `pollinationOffers` (`registry-apiary-contracts.ts:145-152`) and copied onto the contract (`:289`).
- **Engine mutation.** `feeCentsPerHive` persisted on contract (`registry-apiary-contracts.ts:284-296`); consumed at settlement (`bees.ts:1374,1378`).
- **Scheduler/Night caller.** Apiary system Night settlement (`bees.ts:1312-1441`).
- **Persisted state + invariants.** `feeCentsPerHive` non-negative integer asserted `invariants-livestock.ts:432-433`; expected settlement recomputed from it `:470-494`.
- **Observation/alert.** Fee visible only via `offers` and `inspect_contracts`; not in observation.
- **Ledger/NAV settlement.** `cash` debit / `livestock_sales` credit (`bees.ts:1428-1439`); `finance.cashCents` refreshed from ledger (`:1511-1517`); scoring includes cash (`scoring.ts:508`).
- **Evidence class:** source-verified; runtime not re-probed.

## Findings

- **BP-03 (High)** — fee is booked as revenue to the farmer (economic inversion vs. the buyer persona). See `findings-and-fixes.md`.
