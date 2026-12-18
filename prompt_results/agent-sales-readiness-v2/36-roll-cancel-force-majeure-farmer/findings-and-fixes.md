# Findings and fixes — roll, cancel, force majeure

Verdict: **NOT READY**. The helpers are live and the fee math is engine-derived, but the public tools
cannot commit their priced outcomes: the roll tool is uninvokable, the cancel/relief contract statuses
are rejected by the invariant hub, and a force-majeure filing creates duplicate Night notices. Three
of six published fee bands are never charged.

Evidence labels: **source-verified** = file/symbol + live-caller chain read in this checkout;
**runtime-probed** = executed with `bun run farmbench play --seed 1` on this checkout (public
dispatcher, no provider, no test suite). The probe script is in
[07-dispatcher-probe.md](07-dispatcher-probe.md).

## Blockers

### M1 [Blocker] `roll_forward_contract` cannot be invoked: required args are the futures shape

- **Where:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (`:577`,
  `roll_forward_contract: [['positionId','position']]`), consumed by `registry.ts#withRequiredArgs`
  (738–785, applied to provider and dispatch schemas at 859–903); compounded by
  `src/farmbench/tools/input-schema-fallbacks.ts#CROSS_CUTTING_HANDLER_ARG_KEYS` (`:145`,
  `roll_forward_contract: ['positionId','position','side']`). The handler reads `contractId`
  (`src/farmbench/tools/registry/advanced-systems.ts#rollForwardContractTool`, `:1439`).
- **Live chain:** registry assembly → dispatcher schema validation → handler. `roll_futures` has no
  required-args entry at all.
- **Evidence:** runtime-probed:
  `roll_forward_contract {contractId:"FWD-0-1-0001",deliveryDay:250}` →
  `VALIDATION_ERROR` ("must have required property 'positionId'" / "'position'");
  `roll_forward_contract {positionId:"FUT-0-1-001"}` → `UNKNOWN_CONTRACT` (`contractId: ""`).
- **Fix:** `registry.ts:577` → `roll_forward_contract: [['contractId','contract_id']]` and add
  `roll_futures: [['positionId','position']]`; `input-schema-fallbacks.ts:145` →
  `roll_forward_contract: ['contractId','contract_id']` plus a `roll_futures` entry. Add a parity
  test that every required group is read by the handler.

### M2 [Blocker] `cancel_forward_contract` produces a `cancelled` contract the invariant hub rejects

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#cancelForwardContractTool`
  (1902–1911) → `src/farmbench/engine/marketing-plan.ts#cancelledForwardTerms` (729–731) →
  `src/farmbench/engine/state/invariants.ts#assertMarket` (`:1805`,
  `['open','pending_payment','settled','defaulted']`) via `assertStateInvariants`
  (`invariants.ts:168`) and `src/farmbench/runner/dispatcher.ts#invokeToolCore`
  (`:1618-1639`).
- **Evidence:** runtime-probed on an open forward:
  `cancel_forward_contract {contractId:"FWD-0-1-0001"}` →
  `VALIDATION_ERROR`, `reason: INVARIANT_VIOLATION`, `message: forward contract FWD-0-1-0001 is invalid`.
- **Fix:** in `assertMarket`, accept excused statuses through
  `src/farmbench/engine/info-state.ts#isExcusedContractStatus` and validate them with their own
  rules (zero delivered/shortfall/receivable, `settlementCents` 0 or null, skip the
  sum-to-quantity rule at 1846–1851).

### M3 [Blocker] A granted force-majeure claim writes `relieved`, rejected by the same invariant

- **Where:** `advanced-systems.ts#claimForceMajeureTool` (2006–2015) →
  `marketing-plan.ts#relievedForwardTerms` (724–726) → `invariants.ts#assertMarket` (`:1805`).
- **Evidence:** source-verified chain; runtime probe of the identical whitelist through the cancel
  path (M2). The grant path additionally requires a non-trafficable field, so it was not probed for
  compute reasons.
- **Fix:** same invariant change as M2, plus a unit case that grants relief and validates state.

### M4 [Blocker] A successful force-majeure filing makes the next Night emit duplicate notice ids

- **Where:** `src/farmbench/engine/market-system.ts#createMarketSystem` night branch (`:549`,
  notices at `:824-844`) and `src/farmbench/engine/finance/compliance-night.ts` (`:202-222`) both
  append `NOTICE-FORCE-MAJEURE-${yearIndex}-${day}` with code `FORCE_MAJEURE_GRANTED` whenever
  `forceMajeure.filed && zeroTicks >= windowTicks` (`src/farmbench/engine/compliance.ts#nightForceMajeureGranted`,
  `:452-459`). `invariants.ts` rejects duplicate notice ids (`:1394-1397`).
- **Why:** any successful `file_force_majeure` satisfies that condition permanently, so the Night
  close after filing throws on a duplicate id.
- **Evidence:** source-verified (two unconditional appenders, one id, one uniqueness invariant).
- **Fix:** emit the notice from one system only, or give the compliance one a distinct id; route both
  through `src/farmbench/core/ids.ts#stableNoticeId`.

## High

### M5 [High] Three of six published fee bands never reach cash

- **Where:** `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` (`:39-47`).
  `htaLockFeeCentsPerBu`/`basisLockFeeCentsPerBu` are read only by the menu
  (`marketing-contracts.ts#contractFeeBandMenu`, 57–90), observation
  (`observe-views.ts:1774-1790`) and advice truth (`market-advice.ts:259-277`);
  `signForwardContract` (411–719) and `priceHtaContract` (726–829) post no lock fee.
  `deferredPayStorageFeeCents` (`calibrated-finance.ts:109-122`) has **zero callers**.
- **Evidence:** source-verified caller inventory.
- **Fix:** charge each band at its owning event (HTA lock at `price_hta`, basis lock at basis signing,
  deferred storage when the receivable is booked and per month to `paymentDay`) as once-keyed
  `marketing`/`cash` postings, or remove the quote lines. Add a coverage assertion that every band
  key has a posting caller.

### M6 [High] Relieved reconciliation writes an invalid `settled` contract and posts without a cash guard

- **Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
  (`:1087-1098` sets `status: 'settled'` with `deliveredQuantity` 0) vs
  `invariants.ts:1838-1842`; the ledger posting at `:1052-1068` does not check cash or use
  `src/farmbench/engine/ledger.ts#payOrAccrue`.
- **Evidence:** source-verified.
- **Fix:** keep the excused status (or add `reconciled`) and store `reconciliationCents`; charge via
  `payOrAccrue`.

### M7 [High] The excused-status predicate is orphaned

- **Where:** `src/farmbench/engine/info-state.ts#isRelievedOrCancelledStatus` (`:167`), documented as
  "used by the state-invariant owner", has no caller; `invariants.ts` does not import it.
- **Evidence:** source-verified (grep over `src/`).
- **Fix:** consume it in `assertMarket` (M2/M3) or delete it and the claim.

## Medium

### M8 [Medium] The observation contract slice is gated on a counter no writer increments

- **Where:** `observe-views.ts#buildSalesObservationSlices` (`:1917-1921`) tests
  `marketSalePaths.contracts > 0`; every writer preserves the prior value
  (`market-system.ts:1111`, `marketing-contracts.ts:976,1394`,
  `market-channels.ts:1104-1106,1318-1320`).
- **Evidence:** runtime-probed: after `sign_marketing_contract` returned OK, `get_observation`
  contained no `"contracts"` slice.
- **Fix:** gate on `state.market?.contracts?.length` (or increment the counter on signing and
  decrement on terminal status), and publish open contract rows with delivery clocks.

### M9 [Medium] In-band caller fee overrides lower the published roll/cancel fee

- **Where:** `marketing-contracts.ts#contractRollOutcome` (`:1543-1562`) and
  `#contractCancelOutcome` (`:1609-1629`); handlers pass caller values at
  `advanced-systems.ts:1474,1493,1818,1825`.
- **Evidence:** source-verified.
- **Fix:** ignore all caller fee overrides and echo them in `ignoredArgs`.

### M10 [Medium] `forceMajeure` is clockless and evidence-less; the weather gate is tautological

- **Where:** `src/farmbench/engine/state/types.ts` (`:472-476`) stores only
  `{zeroTicks,windowTicks,filed}`; `marketing-contracts.ts#fileForceMajeureRecord` (`:281`) writes it
  with no date and does not persist the evidence string; the claim's `weatherRecord` is
  `zeroTicks >= windowTicks` (`:276`), and whichever disjunct allowed the filing still holds at claim
  time, so the `inspectorSignoff || weatherRecord` gate (`forceMajeureClaimStatus`, 1671–1677) is
  effectively "filed" and adds no independent check. `zeroTicks` comes from a same-day field
  snapshot (`compliance.ts:904-910`).
- **Evidence:** source-verified; runtime probe shows the no-trafficability refusal.
- **Fix:** stamp filed year/day/evidence kind, expire after a published window, derive accumulated
  zero-traffic ticks from persisted per-tick state, and keep inspector sign-off as an independent
  alternative.

### M11 [Medium] The seller-shortfall marker doubles as a buyer-default marker

- **Where:** `marketing-contracts.ts#settleDueForwardContracts` writes `buyerDefaultKey` on the
  farm's own shortfall (`:1367-1377`) and the deferred-payment branch reads it as a buyer default
  (`:878-883`), applying the 50% haircut (`BUYER_DEFAULT_HAIRCUT_PCT`, 148), buyer blacklist
  (979–983), −25 standing (984–987) and a 0%-recovery collection (940–967, 163).
- **Evidence:** source-verified.
- **Fix:** separate keys (`seller_shortfall:` vs `buyer_default:`) and settle payments only for
  `pending_payment` contracts.

### M12 [Medium] Rolling re-prices non-HTA contracts to spot with no slot/capacity recheck

- **Where:** `advanced-systems.ts:1483-1486,1550-1555`.
- **Evidence:** source-verified.
- **Fix:** preserve the contract price by default (or require an explicit `acceptReprice`) and
  revalidate delivery slot and buyer `capacityBu`.

### M13 [Medium] Relief's economic benefit is not observable

- **Where:** `claim_force_majeure` posts nothing (`advanced-systems.ts:2017-2038`); the waived
  buyback and the reconciliation fee post only at delivery (`marketing-contracts.ts:1049-1068,1343-1366`).
- **Fix:** publish `waivedBuybackCents` on the relief result/notice and reconcile it with the fee.

## Low

### M14 [Low] Buyback cannot accrue and leaves no standing trace
`advanced-systems.ts:1835-1844` refuses instead of `payOrAccrue` (as `marketing-contracts.ts:1351-1357`
does). **Fix:** use `payOrAccrue`; record a bounded cancellation entry.

### M15 [Low] Same-day re-filing duplicates the filing notice id
`marketing-contracts.ts:286-296` appends `NOTICE-FORCE-MAJEURE-FILED-<year>-<day>` unconditionally.
**Fix:** idempotent `ALREADY_FILED` or `uniqueNoticeId`.

### M16 [Low] Relief discards partly delivered bushels
`marketing-plan.ts:697-721` zeroes `deliveredQuantity`; `marketing-contracts.ts:1049-1051` then charges
the full quantity. **Fix:** carry delivered quantity and charge only the remainder.

### M17 [Low] Helpers price but do not own the contract patch
`contractRollOutcome`/`contractCancelOutcome` return economics only; handlers rebuild the patch
(`advanced-systems.ts:1550-1566,1902-1911`). **Fix:** return and apply one patch.

### M18 [Low] Observation publishes fee bands in two partial slices
`observe-views.ts:1770-1786` (three bands) versus the gated contract slice. **Fix:** one complete
marketing block with claim status.

### M19 [Low] Cancel/relief do not touch buyer standing
`advanced-systems.ts:1902-1945,2006-2038`. **Fix:** document the excused-neutral policy or record a
bounded standing delta.

## Verified working

- **source-verified** All three outcome helpers have live registry callers
  (`advanced-systems.ts:1489,1821,1989`; plus `quotes.ts:756`, `compliance.ts:836`).
- **source-verified** The roll handler would post the engine roll fee and re-price from the engine
  quote; a priced HTA is not re-priced (`advanced-systems.ts:1478-1533`).
- **source-verified** The cancel handler derives the buyback from the engine spot plus the shared
  shortfall adder and posts spread and fee as separate balanced legs
  (`marketing-contracts.ts:1592-1645`; `advanced-systems.ts:1845-1901`).
- **source-verified** The force-majeure claim ignores caller evidence booleans; the filing derives
  tick counts from field trafficability and echoes caller ticks (`advanced-systems.ts:1976-1988`;
  `compliance.ts:896-910`).
- **runtime-probed** `claim_force_majeure` without a filing → `CLAIM_DENIED`/`NOT_FILED`; with forged
  `filed/inspectorSignoff/weatherRecord` booleans → same denial with `ignoredArgs` echoed.
- **source-verified** A minimum-price signing fee is posted to cash from the published band
  (`marketing-contracts.ts:623-655`).
