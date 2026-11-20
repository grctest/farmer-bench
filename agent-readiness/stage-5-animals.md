# Stage 5 — Animals: buying, care, health, and products

**Agent goal:** acquire livestock, keep feed/water/care current, collect products, and sell animals or products without corrupting state.

Intent: `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-plumbing.md#Livestock tools`, `lat.md/tool-domains.md#Bee and apiary actions`, `lat.md/community-welfare.md#Animal care`.

## What works (verified)

- The opening 60-head `layer` flock `H-001` can be fed, watered and collected through `manage_livestock` (`action: 'feed' | 'water' | 'collect'`) with real inventory/ledger/reserve effects (`src/farmbench/tools/livestock/registry-livestock.ts:127-141, action tables :1203-1210`; verified `feed` created `feedReserveKg: 50` and a quality record).
- `buy_livestock` creates a new herd and activates the livestock domain: verified `{species:'beef_cow_calf', head:10}` → `H-002`, 1,500,000¢ charged, `HERD_CAPACITY_CAPS` enforced (`src/farmbench/tools/livestock/registry-livestock-sales.ts:534-543, 570-629, 671-721`; `src/farmbench/engine/active-domains.ts:11-15`). `manage_livestock` is gated by both `available: state.livestock.length > 0` and `prerequisite: 'livestock'`, and the dispatcher supplies `enablingTool: 'buy_livestock'` on denial (`src/farmbench/tools/livestock/livestock.ts:18-19`; `src/farmbench/runner/dispatcher.ts:865-879`).
- Livestock action tables are fully wired: core `feed/collect/water/sell`, husbandry `dry_off/breed/pregnancy_check/assist_birth/call_vet/treat/dehorn/castrate/tag_id/hoof_trim/dental/...`, follow-ups (movements, disease, standstill, colostrum, cull advice), and bee actions all dispatch to real engine functions (`registry-livestock.ts:1203-1210, 1255-1274, 1022-1052`; `registry-livestock-bees.ts:28-71`).
- Product sales work: `sell_product` → `sellLivestockProduct` with catalog prices and withdrawal gates (`src/farmbench/tools/registry/markets.ts:810-870`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:75-532`). Eggs are sold by the scripted driver each day (`src/farmbench/runner/scripted.ts:563-575`). `send_to_processing` books a 14-day receivable.

## CRITICAL BUG (F1) — a routine health action kills the run

**Reproduced end-to-end.** `manage_livestock({action:'pregnancy_check', herdId:'H-002'})` returns `OK` but leaves `finance.cashCents` at the pre-fee value while the ledger cash dropped by the fee:

```
after pregnancy_check: finance.cashCents=8500000  ledger.cash=8498500  MATCH=false
invariants THREW: TypeError: ledger cash must equal the finance cash balance
end_phase THREW: TypeError: ledger cash must equal the finance cash balance
```

Root cause: the handler posts to a **new** `ledger`, then computes cash from the **old** `state.ledger`:

```ts
const ledger = postLedgerEntry(state.ledger, ...);
...
finance: { ...state.finance, cashCents: accountBalanceCents(state.ledger, 'cash') }
```

Locations: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:562-579` (`pregnancy_check`), `:688-739` (`assist_birth`), and the `call_vet` fee branch around `:781-801`. The invariant that fires is at `src/farmbench/engine/state/invariants.ts:695` and runs on every tick (`src/farmbench/engine/tick.ts:93-95`), so the next `end_phase` throws an uncaught error and the agent's run terminates abnormally.

**Fix:** change all three to `accountBalanceCents(ledger, 'cash')` (use the freshly posted ledger). Add a regression test that calls each action and asserts `accountBalanceCents(state.ledger,'cash') === state.finance.cashCents`, then advances a phase. This is a one-line-per-site fix with a large correctness payoff.

## Other animal-surface issues

| Issue | Evidence | Impact / fix |
|---|---|---|
| `sell` silently ignores `priceCentsPerHead` / `priceCentsPerKg` | `registry-livestock.ts:957-970, 1184` returns them in `ignoredArgs` | An agent that tries to negotiate a price gets engine pricing with no error. Document in the tool description or honor the price. |
| `sell_product` rejects any `priceCents` argument with `INVALID_SALE` | `registry-livestock-sales.ts:83-92` | Surprising hard rejection; align with `sell`'s tolerant behavior. |
| `manage_bees` `water` mutates state in place | `registry-livestock-bees-actions.ts:369-375` | Works, but breaks the immutable-state convention and can fool identity-keyed caches (`lat.md/design-decisions.md#Immutable state`). Return a copied state. |
| Misleading repair hint on broken waterer | `registry-livestock.ts:655-666` vs `:838-877` | Agent is told to call a tool when the same action can self-resolve. Clarify the hint. |
| Care/welfare APIs are extensive but optional | `lat.md/livestock.md#Owner load and wellbeing`, `lat.md/community-welfare.md#Animal care` | Fine for a profitable year; agent can ignore most of them. |

## Practical agent animal loop

`buy_livestock` (if expanding) → `manage_livestock feed/water` daily (watching `get_herd_status` care ages) → `manage_livestock collect` when `productUnits >= 1` → `sell_product({product:'eggs', qty})` each day. **Avoid the three broken husbandry fee actions (F1) until fixed.**

**Next:** [stage 6 — storage and sales](stage-6-storage-and-sales.md).
