# Stage 7 — Saved seed and relicensing

**Gate result:** Exposed ✓ (generic paths) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SEED-08).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `SAVED_SEED_PRICE_SHARE` prices saved seed at 30% of list | `input-market.ts#SAVED_SEED_PRICE_SHARE:285` | source-verified | Effective ✓ (generic) |
| `relicenseSeedLot` returns a new lot with `traitLicensed:true` | `input-market.ts#relicenseSeedLot:465-467` | source-verified | Executed ✓ (generic) |
| Saved seed defaults to untested/vigor 0.8 until a germination test | `input-market.ts#mintOrderedSeedLot:480-528` | source-verified | Effective ✓ (generic) |
| `refugeOrderGate` fails closed for refuge-requiring programmes | `input-market.ts#refugeOrderGate:1178-1229` | source-verified | Effective ✓ (generic) |
| No flower programme row → no trait/relicensing requirement | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:610` | source-verified | **Effective ✗** (SEED-08) |
| No flower SKU/lot can be saved or relicensed today | `catalog/data/products/`; `input-market.ts:453,1255` | source-verified | Reachable ✗ (SEED-01) |

## Full trace

- **Public tool / action + schema.** `order_input` with `savedSeed`/`traitLicensed`/`germTested` options; `relicense_seed_lot` tool if registered in `tools/registry/inputs.ts`. No flower SKU or programme.
- **Registration / availability predicate.** `registry.ts:714`; refuge gate reads signed specialty contracts (`input-market.ts:1103-1130`); no flower contract.
- **Handler.** `relicenseSeedLot:465` clones the lot with the licence flag; `mintOrderedSeedLot:475` defaults saved seed to poorer quality; both generic.
- **Engine mutation.** Generic lot seam mutation only; no flower lot.
- **Scheduler / Night caller.** `deliverDueInputOrders:976` mints lots; no flower delivery.
- **Persisted state and invariants.** `SeedLotState.traitLicensed`/`germTestYearIndex` validated at `state/invariants.ts:102`; no flower lot.
- **Observation / alert.** `refugeOrderGate` emits `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` for known programmes; no flower notice.
- **Ledger / NAV settlement.** Saved-seed cleaning share applies only to resolvable SKUs; no flower posting.
- **Exact symbols.** `input-market.ts:285,334,359,465,475,1084,1178`; `specialty-contracts.ts:610`.

## Defects

SEED-08 (Medium): no flower saved-seed/relicensing or refuge enforcement. The generic paths are live and would need explicit flower programme rows before being safe.
