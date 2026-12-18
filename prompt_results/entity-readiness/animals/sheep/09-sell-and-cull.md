# Stage 09 — When to sell or cull, and price by quality

**Verdict: partially functional.** Cull eligibility is state-derived and every outlet shares the sale gate and procedure/welfare pricing. The processor's sheep payout is flat per head with no weight or maturity gate, which makes the "sell too early forfeits value" premise false and inverts the live-sale versus processor comparison (SHEEP-02).

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `cullClassForHerd` marks a sheep `lame_ewe` when aged ≥ 2,190 d, condition ≤ 2, health < 75, disease present, or lameness score ≥ 2; otherwise `prime` | source-verified | `src/farmbench/engine/livestock-cohorts.ts:1679-1712` |
| Cull class discount table prices `lame_ewe` at 0.55 and `prime` at 1.0 | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:2624-2632` |
| `cullQuoteForHerd` derives weight (or an 80 kg sheep default), 397¢/kg, condition factor and procedure multiplier from state | source-verified | `registry-livestock.ts:2582-2622`; `src/farmbench/engine/livestock-breeding.ts:86-137` |
| Live-head sales ignore caller price and only let the caller make the cull class worse | source-verified | `registry-livestock.ts:2739-2780` |
| Every live and product outlet calls `livestockSaleGate` | source-verified | `livestock-sale-gate.ts:471-755`; `registry-livestock.ts:2640-2717`; `registry-livestock-sales.ts:393-464` |
| The sheep processor payout is `round(20_000 × gradeMultiplier(sheepGrade))` per head, with no sheep weight or maturity gate | source-verified | `src/farmbench/tools/registry/markets.ts:1670-1714` |
| Only feedlot gets a `not_ready` processor refusal | source-verified | `markets.ts:1566-1582` |
| Lamb at 180¢/lb and wool at 113¢/lb settle through the catalog base and lot grade | source-verified | `src/farmbench/catalog/data/products/livestock.json`; `registry-livestock-sales.ts:646-701` |
| Cull quote is a read-only projection kept separate from the mutation | source-verified | `registry-livestock.ts:2582-2622` |

## End-to-end trace

- **Exposed.** `manage_livestock action:sell` (live head), `cull_livestock`, `send_to_processing`, `sell_product`, `manage_processor_queue`, `get_quotes` (cull).
- **Reachable.** Live flock, head count, cash for fees, processor slot.
- **Executed.** Handler → gate → price → `removeHeadAndValue` → movement record → ledger (`livestockSaleBookValueEntries`).
- **Effective.** Head and book value are removed once; proceeds post to cash or receivables; welfare and procedure history move the price.
- **Observable and recoverable.** Cull quote tool shows class, lateness and price before committing; refusals name the enabling tool.
- **Settled and durable.** Movement records and the sale ledger persist; a retry cannot resell retired ids (`saleGateForHerd` scoped check).
- **Repeatable and economical.** A second sale re-quotes from the remaining herd.

## Findings

### SHEEP-02 (High) — flat per-head processor payout with no weight or maturity gate

The sheep branch of `send_to_processing` pays `round(20_000 × gradeMultiplier(sheepGrade))` per head (`markets.ts:1712-1714`). Unlike swine and feedlot it never multiplies by carcass weight, and unlike feedlot it has no `not_ready` refusal (`markets.ts:1566-1582`). The sale gate admits immature live sheep (`allowImmatureLiveSale: true` on the live path; only broilers carry a maturity check in the gate, `livestock-sale-gate.ts:699-738`). Because gestation adds free head (1.5 lambs per ewe) and a newborn lamb is paid nearly a full head value, the "sell a lamb too early forfeits value" premise is false: early sale pays almost the same as a finished sale, and the flat price can exceed the weight-based live-sale quote for a light animal (a 25 kg sheep quotes roughly 8,000¢ live versus ≥ 18,000¢ at the processor).

Fix: price sheep processing from persisted carcass weight and grade (as swine does with a dressing share), and add a sheep `not_ready`/immature refusal using `cullClassForHerd` plus market weight from `SPECIES_GROWTH_CURVES.sheep`.
Positive scenario: a 55 kg finished lamb pays more than a 4 kg newborn; the newborn is refused with `NOT_READY`. Negative scenario: a cull ewe still settles at its graded cull value.

### Verified guards

- A caller cannot upgrade a cull class or shorten lateness (`registry-livestock.ts:2761-2780`).
- A caller cannot set the live price, commission or shrink; those keys are echoed as ignored.
- Lamb and wool sales cannot bypass withdrawal: the same gate runs for the product species herd and the lot lineage is checked (`registry-livestock-sales.ts:750-795`).
- A dead animal cannot be sold: `DEADSTOCK_NOT_SALEABLE` is returned before cash posts (`livestock-sale-gate.ts:668-685`; `registry-livestock.ts:2849-2870`).
