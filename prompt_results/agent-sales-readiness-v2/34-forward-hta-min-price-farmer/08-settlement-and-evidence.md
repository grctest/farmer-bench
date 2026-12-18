# Stage 8 — Settlement and evidence

Question: does a fixed-seed season show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## Scope note

A full 365-day scored season was **not run** in this audit: the operator restricts compute to
lightweight targeted probes. Instead the exact settlement functions were driven on seed 1 through
(a) the play CLI's real dispatcher session and (b) direct engine probes with an injected grain lot.
That is the fixed-seed evidence form the prompt allows, and it exercises the same functions
`createMarketSystem` calls every phase.

## Probe 1 — dispatcher signing probe (seed 1, play CLI)

```
bun src/farmbench/cli.ts play --seed 1 --script /tmp/opencode/probe-contracts.txt
```

Observed:
- cash 10,000,000 → 9,999,250 after signing forward + hta + basis + min_price (750c = min-price fee);
- `FWD-0-1-0001` forward @481; `FWD-0-1-0002` hta @460 (`pricingVariant: hta`);
  `FWD-0-1-0003` basis @460 basis 10; `FWD-0-1-0004` min_price @500;
- caller `priceCents: 999` → `VALIDATION_ERROR` (engine-set prices);
- `price_hta FWD-0-1-0002` → `htaPriced: true`; second call → `VALIDATION_ERROR` already priced.

## Probe 2 — dispatcher exit probe (seed 1, play CLI)

```
sign_marketing_contract {corn, spot_elevator, 100 bu, forward, day 2}
cancel_forward_contract {contractId: FWD-0-1-0001}
```

Observed: `{"ok":false,"code":"VALIDATION_ERROR","data":{"tool":"cancel_forward_contract",
"reason":"INVARIANT_VIOLATION","message":"forward contract FWD-0-1-0001 is invalid"}}`, and
`get_contract_terms` still shows status `open`. `cancel_forward_terms` writes status `cancelled`
(`marketing-plan.ts#cancelledForwardTerms`), which `invariants.ts#assertMarket` does not accept
(only open/pending_payment/settled/defaulted, lines 1805–1807). `claim_force_majeure` writes
`relieved` (`advanced-systems.ts` lines 2006–2009) and fails the same way by the same chain; it was
not run because it needs filed force-majeure evidence.

## Probe 3 — engine settlement probe (seed 1)

Script `/tmp/opencode/probe-settlement.ts` (run with `bun`), abbreviated to the load-bearing calls:

```ts
const run = await createRun({ seed: '1' });
const base = run.state;
const lot = (id, quantity, moisturePct = 14) => ({ id, productId: 'corn', quantity,
  unit: 'bu', valueCents: Math.round(quantity * 460), moisturePct, grade: 'US No. 1' });

// per variant: sign 100 bu, optionally price_hta, move corn 460 -> 600, settle
let state = { ...base, inventory: [...base.inventory, lot('L-900', 200)] };
state = signForwardContract(state, { cropId: 'corn', buyer: 'spot_elevator', quantity: 100,
  unit: 'bu', basePriceCentsPerUnit: 460, deliveryDay: 1, deliverySlot: 'morning', type }).state;
state = setCornPrice(state, 600);
const settled = settleDueForwardContracts(state, state.clock);
assertStateInvariants(settled); // PASS for forward/hta/priced hta/basis/min_price
```

Observed (one row per case):

```
forward   (market 460->600): cash +48,100  settled price 481  invariants PASS
hta       (unpriced):       cash +60,000  settled price 600  invariants PASS
hta       (priced):         cash +46,000  settled price 460  invariants PASS
basis     (+10):            cash +61,000  settled price 610  invariants PASS
min_price (floor 500):      cash +59,250 net (60,000 - 750 fee)   invariants PASS
maxMoisturePct 15 vs 20%:    delivered 0, shortfall 0, status settled
                            invariants THROW "forward contract FWD-0-1-0001 is invalid"
shortfall 60 bu:            cash -9,260; LIEN 28,500; marker buyer_default:FWD-0-1-0001;
                            invariants PASS
deferred_pay 40/100 then payment day 2:
                            "Deferred payment received (buyer default haircut 9200c)";
                            blacklist ["spot_elevator"]; invariants PASS
status cancelled:           invariants THROW "forward contract FWD-0-1-0001 is invalid"
```

Probe 4 (with `catalog.grainHandling`): wet 200 bu @20% against 100 bu → PASS; wet 40 bu @20%
against 100 bu → `delivered 37.3, shrink 2.7, shortfall 60`, invariants THROW.

## What this shows

- **Real:** variant pricing (locked/spot/spread/floor), one-shot HTA lock, the min-price fee, cash
  posting, receivables for deferred pay, and the buyback amount.
- **Cosmetic or broken:** HTA and basis lock fees (never posted), the buyback lien (never read),
  moisture-spec excusal (invalid state), wet shortfall (invalid state), contract cancel/relief
  (uncommittable), and the deferred-pay "buyer default" (triggered by the farm's own shortfall).
- **Scenario-level coverage gap:** the v6 persona lens for this scenario
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts` line 1339) is a `marketLens` on
  `market.corn contract price` (550 vs 300) with labels `min-price-held`/`min-price-breached`; it
  does not sign, deliver or settle a contract. Its runner
  `src/farmbench/runner/scenario-library.ts#runV6PersonaCounterfactuals` is called only from
  `tests/unit/v6-counterfactual-docs.test.ts`, so no production path exercises it.

Verdict: the narrow clean-delivery loop transmits real value, but the full persona loop
(sign → price → deliver conforming/wet → shortfall → exit) does not survive a season at
`NOT-READY`.
