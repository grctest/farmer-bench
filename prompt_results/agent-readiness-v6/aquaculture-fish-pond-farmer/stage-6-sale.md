# Stage 6 - Sale

**Run identity:** seed `1` · realism_v1 · standard opening · 365 days · source-only.
**Stage verdict:** Partially functional.

The engine sale is coherent - lien-guarded, integer pounds, FIFO lots, grade-priced, once-posted cash - but the provider-visible `sell_fish` schema does not declare `quantityLb`, the only argument the handler needs, while it does declare lot ids that the handler ignores. A schema-driven agent cannot price a sale, and an agent that follows the advertised lot ids gets `INVALID_QUANTITY`.

## Persona path

1. After a harvest (currently unreachable, AQ6-01) inventory holds `FISH-<pond>-<year>-<day>` lots with `productId:'fish'`, `unit:'lb'`, quantity, value and grade.
2. `sell_fish({quantityLb: N})` → lien guard over every fish lot → dead/zero lot check → available check → FIFO consumption with the shared consumption gate → price `min(lot value/lb, 500 × grade multiplier)` → `cash` debit / `livestock_sales` credit.
3. `sell_fish({lot_id: 'FISH-...'})` → `quantityLb` is absent from the schema and defaults to 0 in the handler → `INVALID_QUANTITY`; the named lot is never read and never echoed.
4. `sell_product({product:'fish'})` → `UNKNOWN_ID` because no fish product row exists; `sell_spot`/`sell_direct` are not fish outlets. `sell_fish` is the sole lawful outlet, as the description says.

## Evidence matrix

| Gate | Public tool / action (exact schema keys) | Registration and availability | Handler → engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `sell_fish` - schema keys `action, advisoryOnly, buyer, buyerId, channel, channelCapLb, grainLotId, inventoryLotId, lot_id, mineralLotId, premiumChannel, priceCentsPerBu, price_basis, proteinLotId, seed_lot_id, sourceLotId, verb, dry_run`; **no `quantityLb`** | one entry, order 152, domain `markets`, phase `M/A/E`, no `available`/`prerequisite`; markets is a dry-run domain | wrapper re-runs the lien guard, then `sellFish(state, numberArg(input,'quantityLb',0), clock)` | none | consumes `state.inventory` fish lots; no new pond state | result `{revenueCents}`; refusals carry no enabling tool | `cash` debit / `livestock_sales` credit | `crop-animal-expansion.ts:657-697`; `registry.ts:392-465`; `input-schema-fallbacks.ts:1401-1420` | source-verified |
| Reachable | lien guard | engine + tool | `fishLienSaleGuard(applications, lots)`; a pledged lot without release refuses `SALE_REQUIRES_LIEN_RELEASE` | n/a | all fish lots checked; caller lot id deliberately ignored | enabling tool `pay_off_lien`/`release_lien` | no mutation | `lender.ts:924-934`; `animal-enterprises.ts:1559-1568` | source-verified |
| Reachable | quantity and availability | engine | safe integer > 0; `quantityLb > available` → `INSUFFICIENT_INVENTORY` | n/a | sums all fish lb lots | clean refusal (registered) | no mutation | `animal-enterprises.ts:1553-1555,1569-1586` | source-verified |
| Reachable | dead/zero lot guard | engine | if any fish lot has `quantity <= 0` or grade `dead`, every sale is refused `DEAD_FISH_NOT_SALEABLE` | n/a | no engine path produces a `dead` grade (mass mortality persists no lot, `:1057-1060`); a zero-quantity lot can block all sales | code unregistered (AQ6-20/05) | no mutation | `animal-enterprises.ts:1570-1583` | source-verified |
| Executed | lot consumption | engine | FIFO over fish lots; shared `fishLotConsumptionBlock` per lot; partial take reduces quantity and value proportionally; full take splices the lot | n/a | inventory remains non-negative; value removed ≤ book value | n/a | no inventory ledger leg | `animal-enterprises.ts:1587-1632`; `food-safety.ts:892-940` | source-verified |
| Effective | grade pricing | engine | booked cents/lb vs `500 × FISH_GRADE_MULTIPLIER[lot.grade]`, payable is the lower; no caller price is read | n/a | grade is stamped at harvest and never re-graded | pond status publishes the multiplier table | revenue reaches cash exactly once | `animal-enterprises.ts:1599-1623`; `market-sale-paths.ts:476-718` | source-verified |
| Effective | price authority | catalog | `fishProvisionalPrice()` reads the `fish-cents-per-lb` provisional row (500), falling back to `FISH_CENTS_PER_LB` only when no valid row resolves | n/a | no `fish` product row in any catalog JSON | readout tags `source: catalog|provisional`, `constantId`, `limitation` | same price in status and sale | `animal-enterprises.ts:55-108`; `provisional.ts:829-837`; `marketing-channels.md:147-151` | source-verified |
| Guard gap | lot identity | tool + engine | `sellFish` has no `lotId` parameter; the wrapper passes only quantity; the schema declares `lot_id`/`inventoryLotId` | n/a | caller lot identity is discarded silently (no `ignoredArgs` echo) | none | sale may consume a different lot than named | `animal-enterprises.ts:1548-1552`; `crop-animal-expansion.ts:666-687` | source-verified |

## Schema derivation

`fallbackInputSchema` (`registry.ts:435-465`) keeps only keys whose words appear in the tool description/name/action (`mutationToolArgKeys`, `:392-413`). The recorded `sell_fish` keys include `quantityLb`, but the description never says "quantity", so `quantityLb` is dropped; `lot` appears in "fish lots", so `lot_id`/`inventoryLotId` survive. The committed `docs/reference/tools/markets-18.json` `sell_fish` entry shows the same omission, so this is not a new drift.

## Findings in this stage

- **AQ6-06 (High)** - `sell_fish` provider schema omits `quantityLb` and advertises ignored lot ids.
- **AQ6-07 (Medium, F14-04)** - `sell_fish` ignores the caller `lotId` and sells FIFO.
- **AQ6-05 (High)** - `DEAD_FISH_NOT_SALEABLE` (and the shared `UNSOUND_LOT`/`RESIDUE_HOLD_ACTIVE`) are unregistered result codes.
- **AQ6-20 (Low)** - the dead-lot refusal is not backed by persisted state and a zero-quantity lot blocks all fish sales.

## What is not proved

No sale was dispatched. The handler path is source-verified; whether a model supplies the undeclared `quantityLb` anyway is a runtime question this audit did not test.
