# 64 — Findings and fixes (seed-supply refuge farmer)

Severity: Critical = core-loop blocker/corruption/crash/money mint;
High = advertised capability dead / materially misleading / economically
exploitable / major compliance gap; Medium = partial mechanic, hidden state,
material friction; Low = localized drift.
All evidence **source-verified** unless noted. Resolved guards M-64-1, SS-01,
SS-04 were re-checked and are **not** listed as open (see `verification.md`).

## 64-H1 (High) — `relicense_seed` can never succeed; each refused planting attempt re-posts the 50,000c fine

**Evidence.**
- Receipt read: `seed_receipt:<lotId>` required at
  `src/farmbench/tools/registry/inputs.ts:541` (in `relicense_seed` invoke);
  enabling tool named is `order_input`.
- No writer: grep `seed_receipt:` over `src/farmbench/**/*.ts` finds only the
  read and the post-check write to `specialtyIdentity.licensingReceipt`
  (`inputs.ts:584`). `order_input`/`placeInputOrder` never append the marker
  to `programsState.applications`.
- Fine path: `postStewardshipFine` (`engine/specialty-contracts.ts:612`) posts
  balanced `fines`/`cash` with **no once-key**; called on every planting
  attempt with `traitLicensed===false`
  (`tools/registry-work-order-planting.ts:941-953`) and every activation
  attempt (`tools/registry-work-order-activation.ts:678-690`), returning the
  fined state. Dispatcher commits it: `session.run = nextRun` unconditional
  (`runner/dispatcher.ts:1743`).

**Impact.** Saved trait seed is permanently unplantable, the advertised cure
is dead, and an agent that retries planting (reasonable behaviour) loses
50,000c per attempt. Persona stage 6 fails recoverable/settled gates.

**Exact fix.**
1. Writer: in `placeInputOrder` (`engine/input-market.ts`, seed branch ~:839),
   when a seed lot is minted with `traitLicensed===false` demand explicit
   relicense purchase path — or simpler and matching the handler contract:
   in `relicense_seed` itself, replace the applications-marker prerequisite
   with a paid-relicense based on the lot's own persisted identity: require
   cash ≥ fine (already checked), then append
   ``seed_receipt:<lotId>`` via the success return's
   `programsState.applications` (the handler already writes
   `licensingReceipt` on the lot at `:582-585`; add the marker there) and
   remove the pre-check, OR write the marker when `order_input` is called
   with `traitLicensed:false` + `savedSeed:true` acknowledging the fine.
   Pick one owner; do not keep a prerequisite no tool can create.
2. Once-key: in `postStewardshipFine`, guard with
   `hasLedgerOnceKey(ledger, 'stewardship:<lotKey>:<yearIndex>')` /
   `postOnceKeyedLedgerEntry` (pattern already used for fuel leaks,
   `engine/fuel-pricing.ts:postFuelTankLeakCostOnce`), keyed by seed lot +
   crop year, so retries return `LICENSE_REQUIRED` with `fineCents:0,
   fineAlreadyPosted:true` and unchanged cash.
3. Return `enablingTool:'relicense_seed'` consistently (activation path
   currently omits it at `registry-work-order-activation.ts:687`).

**Proposed regressions (not run in this audit).**
- `+` positive: order saved trait seed (`savedSeed:true,traitLicensed:false`),
  call `relicense_seed` with the delivered lot id and sufficient cash →
  `OK`, cash −50,000 once, lot `traitLicensed:true`, marker persisted,
  planting that lot then binds and consumes seed once.
- `-` negative: attempt planting the unlicensed lot twice → first attempt
  `LICENSE_REQUIRED` fine 50,000, second attempt same code with
  `fineAlreadyPosted:true`, cash unchanged between attempts, no work order created.

## 64-M1 (Medium, = M-64-2) — Refuge order gate can never activate

**Evidence.** `refugeRequirementForSeedProduct`/`programmeRequiresRefuge`
(`engine/input-market.ts:1140-1184`) require a `refuge` document string;
every list in `SPECIALTY_PROGRAMME_TERMS`
(`engine/specialty-contracts.ts:646-999`, read in full) lacks one; signed
contracts reuse the programme list. Gate therefore always returns OK
(`input-market.ts:1242-1245`). Gate also ignores attested acres
(`void attested:1246`) and reads only previously persisted identity acres —
a first-order deadlock even if a programme gained the document tomorrow.

**Exact fix.** Add an explicit machine-readable field instead of string
matching: add `refugeRequiredPct?: number` to `SpecialtyProgrammeTerms`
(`specialty-contracts.ts:508` area) and set it (0.2) on trait-corn/soy
programmes that are meant to require refuge; change
`refugeRequirementForSeedProduct` to read that field (keep the string test
as fallback for contract documents). In `refugeOrderGate`, when no persisted
evidence exists, accept the attested `refugeAcres/refugeTotalAcres` from
this order (validate finite/bounds as handler already does), persist them
via the scheduled item's `specialtyIdentity` (already wired at
`input-market.ts:851-856`), and only fall back to `REFUGE_REQUIRED` when
neither persisted nor attested evidence exists.

**Regressions.**
- `+`: sign a refuge programme, order approved trait seed with
  `refugeAcres=20, refugeTotalAcres=100` → OK, identity persisted on lot;
  second order with no attestation reads persisted evidence → OK.
- `-`: same programme, order with `refugeAcres=10/100` (or none) →
  `REFUGE_SHORTFALL`/`REFUGE_REQUIRED`, state unchanged (no prepaid debit,
  no scheduled item).

## 64-M2 (Medium, = M-64-3) — Planting-side refuge check unreachable by default and dead even when forced

**Evidence.** `createPlantingWorkOrder` runs the check only if
caller supplies strict policy (`registry-work-order-planting.ts:1405-1434`,
`strictPolicyFromInput` at `registry-work-orders.ts:125-141`, default
`'advisory'`); forced-strict delegates to dead gate (M1).

**Exact fix.** Derive strictness from state, not caller input: compute
`refugeRequirementForSeedProduct`-equivalent from the signed contract +
seed product inside `createPlantingWorkOrder` (export a small
`refugeRequirementFor(state, productId)` from `input-market.ts`), and when a
requirement exists, check persisted lot/field refuge evidence with
`refugeComplianceMet` (20%); refuse with `REFUGE_SHORTFALL` +
`enablingTool:'order_input'` before activation, returning input state
unchanged. Keep `refugePolicy` as an additional opt-in only.

**Regressions.**
- `+`: refuge programme signed, lot identity shows 20% refuge → planting binds.
- `-`: refuge programme signed, lot/field evidence 0% (no attestation ever
  persisted) → planting refused `REFUGE_SHORTFALL`, seed not consumed, no fine.

## 64-M3 (Medium) — Neutral-standing orders fill ~90%; quote does not disclose it

**Evidence.** `placeInputOrder` standing factor
`inputAvailability(orderStock, qty, score/100)` (`input-market.ts:668-676`);
neutral score 50 (`engine/reputation.ts#defaultCounterpartyReputation:132`,
`DEFAULT_REPUTATION_SCORE`) → factor 0.9 in `inputAvailability:163-166`.
Quote `available` ignores standing (`market-input-quote.ts:82-88`).
Bulk-tier loss at thresholds is in 65-M1 (same mechanism).

**Exact fix.** In `inputMarketQuote`, compute `expectedFillable(quantity?)`
is not possible without quantity — instead publish
`supplierStandingScore, supplierStandingFillFactor` (0.8+0.2×score/100) and
`standingPriceMultiplier` on each quote (values already computed in
`placeInputOrder:669-672`), and make `order_input` result echo them
(already does: `supplierStandingScore/Factor` at `:975-976` — quote side is
the gap). Optionally document in `get_input_market` description that exact
totals need `ceil(qty/factor)`.

**Regressions.**
- `+`: neutral farm quote shows `fillFactor≈0.9`; ordering 1,000 units
  returns `fulfilledQuantity:900` (or documented rounding) matching quote.
- `-`: ordering with `supplierStockUnits:999999` still returns engine
  `supplierStockUnits=cap` and `ignoredArgs:['supplierStockUnits']` (SS-04 guard).

## 64-M4 (Medium) — Stock caps are per-order only; cumulative on-hand+incoming never counted; persisted-stock seam dead

**Evidence.** `extendedSystems.inputMarket.stock` read at
`input-market.ts:659`, never written (grep, §05). Cap applied to single
order quantity only (`:658-676`); inventory/scheduled sums never consulted.

**Exact fix.** Either (preferred) enforce cumulative cap in
`placeInputOrder`: `existing = Σ inventory[product] + Σ scheduled[input_delivery,product].quantity`;
`headroom = max(0, cap − existing)`; `orderStock = min(cap, headroom)` with
rejection/partial code naming `onHand/inTransit/headroom`; and delete or
wire the dead persisted seam. Or, if per-order supplier cap is the intended
design, rename/document `capUnits` as *per-order supplier cap* in
`get_input_market` and remove the dead seam read. Do not leave both claims.

**Regressions.**
- `+`: fresh farm orders seed up to cap → OK/PARTIAL per standing fill.
- `-`: after receiving cap-adjacent stock, a further order beyond cumulative
  cap → `PARTIAL_FILL`/`STOCK_OUT` with headroom fields, cash only debited
  for fulfilled amount.

## 64-L1 (Low) — Provider-schema parity for seed-lot/refuge keys not verifiable from TS lists

**Evidence.** Closed schema from `fallbackArgKeysFor` (`tools/registry/schema-extras.ts:20-46`);
TS-visible COMMON/V3/V6 lists (`input-schema-fallbacks.ts:771,604,703`) lack
`refugeAcres, savedSeed, traitLicensed, germTested, qty, supplierStockUnits`;
per-tool truth is in minified `input-schema-fallbacks.json` (grep overflow).

**Exact fix.** Add the handler-read keys for `order_input` to a TS-owned map
(e.g. extend `CROSSFIX_HANDLER_ARG_KEYS` in `input-schema-fallbacks.ts` with
an `order_input` entry listing both camel/snake spellings) so parity is
reviewable without the JSON; regenerate JSON in the same change.

**Regressions.**
- `+`: exported schema for `order_input` (`exportToolSchemas`) contains
  `refugeAcres, refugeTotalAcres, savedSeed, traitLicensed, germTested, qty, item, varietyId`.
- `-`: unknown key `refugeAcresXYZ` on `order_input` → `VALIDATION_ERROR` (closed schema retained).

## 64-L2 (Low) — Strike/price-shock draws are per supplier-day, not per order

**Evidence.** Draw coordinates `supplier_strike:<year>:<supplier.id>` /
`supplier_price_shock:<year>:<supplier.id>` with day as uniform coordinate
(`input-market.ts:690-709,763-779`): same-day retries by same supplier hit
the same outcome; documented nowhere in result data.

**Exact fix.** Include `orderAttemptKey` in data (`strikeDraw` coordinate)
or key draws by scheduled order id once minted (move draw after `PO-` id
allocation, or include `ledger.postings.length` in coordinate). Minimal:
echo `priceShockDrawApplied/strikeDrawApplied` booleans already partly
present (`priceShockApplied`); add `strike` boolean on OK results too.

**Regressions.**
- `+`: two identical same-day orders under a striking supplier both return
  `STOCK_OUT{strike:true}` deterministically (current behaviour documented).
- `-`: after fix, second order's draw is independent; test pins key includes order id.
