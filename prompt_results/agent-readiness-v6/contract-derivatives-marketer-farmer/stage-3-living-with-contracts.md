# Stage 3 — Living with contracts

**Status: source-supported with defects (F-05 Medium; F-07 Low).**

Run identity: 365-day season; `seed` / `rulesetId` / opening scenario not exercised. All claims `source-verified`.

## Evidence matrix

| Gate | Result | Evidence | Source |
|---|---|---|---|
| Exposed | Pass | `roll_forward_contract` (order 122.5), `cancel_forward_contract` (122.6), `claim_force_majeure` (122.7); each exactly one registration, phase `*`, domain `markets`. | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` |
| Reachable | Partial | Tools are always phase-exposed (`*`); roll requires an open contract and a positive engine quote. Deferred-pay roll past the payment date produces an invalid contract and is rejected only by the invariant as `INVARIANT_VIOLATION` (F-05). | `roll_forward_contract` handler; `src/farmbench/runner/dispatcher.ts#invokeTool` invariant gate |
| Executed | Pass | Roll reprices from `marketPrice` for plain forwards and preserves locked price for priced HTA/basis/min-price; fee override honoured only inside `CONTRACT_FEE_BANDS.htaRoll`; cancel buys back at `max(contract, spot+15)` plus `htaShortfallCancellation` fee; force majeure reads recorded state only. | `src/farmbench/engine/marketing-contracts.ts#contractRollOutcome`, `#contractCancelOutcome`, `#forceMajeureClaimStatus` |
| Effective | Pass | Roll moves delivery date and re-prices; cancel/relief rewrite to `cancelled`/`relieved` with all settlement fields zero (`excusedContractTerms`); ledger postings apply once and notices persist. | `src/farmbench/engine/marketing-plan.ts#cancelledForwardTerms`, `#relievedForwardTerms`, `#forwardReliefNotice` |
| Observable | Pass | Roll returns fee, price delta, `pricePreserved`, unrealized spread; cancel returns buyback/fee/net; force-majeure returns claim status; notices `CONTRACT_CANCELLED`, `FORCE_MAJEURE_*.` | handlers; `observe-alerts.ts` |
| Settled/durable | Pass (except F-05) | Invariants admit `cancelled`/`relieved` only in closed form; once-keys on fee postings; force majeure state persisted. | `src/farmbench/engine/state/invariants.ts` contract block |

## Trace

- **`roll_forward_contract` (`*`)** — requires `contract.status === 'open'` and `remaining > 0`; `spotPrice` from `marketPrice`; `htaPriceLocked ? contract.price : spot`; for `basis`/`min_price` the price is preserved. `contractRollOutcome` clamps a caller `feeCentsPerUnit` to `CONTRACT_FEE_BANDS.htaRoll` (3–5 c/bu, midpoint 4), else `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`. The roll fee is posted from cash; the spread is reported as unrealized only. New `deliveryDay` validated 1..365, year rolls when day is earlier than today.
- **`cancel_forward_contract` (`*`)** — buyback `max(contractPrice, spot + 15)`; fee from `CONTRACT_FEE_BANDS.htaShortfallCancellation` (10–15 c/bu) with band check; `INSUFFICIENT_FUNDS` when the net cost exceeds cash; posts settlement spread and fee separately; sets contract to `cancelled` with all settlement fields zero; persists a `CONTRACT_CANCELLED` notice.
- **`claim_force_majeure` (`*`)** — reads persisted `state.forceMajeure` (`filed`, `zeroTicks`, `windowTicks`), a `SAFETY_INSPECTION_DONE` notice/application, or `zeroTicks >= windowTicks`. Caller booleans are ignored and echoed in `ignoredArgs`; denied claims return `CLAIM_DENIED`; granted claims rewrite the contract to `relieved` and emit `FORCE_MAJEURE_RELIEF`.
- **Evidence path** — `file_force_majeure` (`src/farmbench/tools/registry/compliance.ts`, order 39.5) derives `zeroTicks` from non-trafficable fields × 4 and calls `fileForceMajeureRecord`; caller tick counts are ignored.
- **Dead fee band** — `deferredPayStorageFeeCents` (5 c/bu/month) has no caller (F-07).

## Findings

- **F-05 (Medium)** — `roll_forward_contract` updates `deliveryDay`/`deliveryYearIndex` but not `paymentDay`/`paymentYearIndex` for `deferred_pay`; rolling past the payment date makes `deferredTermsInvalid` true and the dispatcher rejects the whole call with `INVARIANT_VIOLATION` instead of a specific contract validation code. See [findings-and-fixes.md](findings-and-fixes.md).
- **F-07 (Low)** — published deferred-pay storage band has no live caller.

## Conclusion

The roll/cancel/force-majeure loop is implemented with bounded fees, engine repricing, non-mint cancellation math and evidence-gated relief. It needs the deferred-pay roll handling (F-05) before it is safe for a marketer who uses deferred-pay contracts.

