# Stage 8 — Settlement and evidence over a 365-day year

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Short answer:** the mechanic is real (probes prove receivable → cash and standing moves), but the committed evidence does not exercise it. The one persona lens named after this scenario prices a corn sale, not slaughter, and no committed 365-day artifact covers the processing loop.

## What is real

- **Cash:** the seed-1 dispatcher probe shows `PROC-0-1-1` settling `receivables 301 → 0` on Night (see [07-settlement.md](07-settlement.md)).
- **Receivables/NAV:** the receivable is a ledger asset read by `computeNav` (`scoring.ts:811`) at par in both bases (`scoring.ts:1063`), so value is visible in NAV from the moment of the send, and in cash after the due Night.
- **Buyer standing:** the seed-1 probe shows `processorStandingScore 50 → 52` after a delivery; missed pickups dock it (`livestock.ts:776-783`).
- **Slots:** the seed-1 slot probe shows `NO_DELIVERY_SLOT` once the booking-day budget is consumed (see [04-slots.md](04-slots.md)).
- **Welfare:** the probe result carries the composed welfare/transport multiplier and the acceptance verdict.

## What the committed evidence actually covers

### The named persona lens is not this persona

`src/farmbench/runner/lifecycle-drivers-environmental.ts:1395-1404` declares:

```
saleLens('42-processing-custom-slaughter-farmer', 'processed lot value',
  { valueCents: 125_000, grade: 'A' },
  { valueCents: 30_000, grade: 'processing' },
  ['processed', 'unprocessed'], 500, 300, 'meat')
```

But `saleLens` (`lifecycle-drivers-environmental.ts:668-716`) hard-codes the lot it sells:

- `saleLot` returns `{ id: 'CF-LOT', productId: 'corn', unit: 'bu', quantity: 100, ... }` (lines 678-691) regardless of the `productId` argument;
- the `productId !== 'corn'` branch (lines 693-703) runs a second `lotTransform` for `'meat'` and then immediately overwrites the inventory with the corn lot;
- `SALE_STEPS` (lines 218-230) calls `sell_spot` with `crop: 'corn'`.

So the lens never touches a herd, a processor, a dressing yield or a receivable. Its committed delta of `55910` cents cash (`docs/reference/scripted-year-baseline.json`, lens `42-processing-custom-slaughter-farmer`, seed `3`, `pass: true`) is a corn grade/price counterfactual mislabelled as custom slaughter.

### No other committed year covers it

- The 120 published lenses are all recorded on seed 3, and the scripted-year reference attempts on all three published seeds are unprofitable (`lat.md` → `scoring.md` → “NAV and counterfactual evidence”; `validity-evidence.md` → “Baselines”).
- The v6 persona harness (`V6_PERSONA_LENSES`, `lifecycle-drivers-environmental.ts:1670-1939`) contains the frost/hail/heat/pest/rain-crusting pairs plus audit-readiness, chore-discipline, feed-safety, filing-accuracy, fuel-tier, herbicide-carryover, land-enterprise, paid-weather, rotation-diversity, spray-resistance, spray-ticket, veterinarian, weaned-calf and weed-seedbank lanes. None is processing or slaughter.
- The scripted farm driver (`src/farmbench/runner/scripted.ts#runScriptedFarmYears`) grows crops and keeps a layer flock; it never calls `send_to_processing`.
- The reference artifact is reproducibility evidence, not profitability evidence: all three published seeds are unprofitable (profits `-23,045,970 / -27,508,202 / -16,597,981` cents per `validity-evidence.md`).

### Test coverage is partial

Read-only grep over `tests/` finds many send-path tests (`tests/unit/w2-sale-gates.test.ts`, `w2-processing.test.ts`, `narrow-seams.test.ts`, `agent-readiness-v2-crossfile.test.ts`, …), but **no test invokes `settleDueProcessing`** or asserts the processor receivable is collected. The slot test (`agent-readiness-v2-crossfile.test.ts:95-157`) only covers same-day capacity, not pickup-day capacity. The pickup-miss reconciliation has no test.

## Honest limits of this audit

We did not run a full 365-day season: the operator forbids the test suite/golden runs for compute reasons, and `lat.md/testing.md` itself notes a full-year replay on the realism grid is impractically slow. Instead we ran four targeted fixed-seed probes (schema export, seed-1 send/settle, seed-1 slot cross-day, seed-29 pickup miss) and traced every claim to a file/symbol pair.

## Verdict

**Not evidenced.** A full-year run is plausible in code and the receivable→cash path demonstrably works, but nothing committed proves the custom-slaughter loop over 365 days, and the lens that claims to represent it measures something else.
