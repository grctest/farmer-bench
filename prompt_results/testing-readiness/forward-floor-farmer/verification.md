# Verification

Re-verified 2026-12-29 against the current `src/` and `lat.md/` tree, plus fixed-seed (`--seed 1`) dispatcher probes. No live model provider was invoked.

## Evidence classes

- `source-verified` — static read of current source.
- `runtime-probed` — executed through `createRun` + `createSession` + `invokeTool` with seed `1`.
- `doc` — stated in `lat.md`.

## Source symbol anchors

| Anchor | File | Symbol | Line | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/marketing-contracts.ts#signForwardContract` | present | exported | 451 | 5 |
| `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT` | present | exported | 147 | 6 |
| `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` | present | exported | 150 | 3 |
| `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | present | exported | 973 | 6 |
| `src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS` | present | exported | 57 | 8 |
| `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` | present | exported | 208 | 21 |
| `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` | present | exported | 144 | 37 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | present | exported | 961 | 39 |
| `src/farmbench/tools/registry/markets.ts#sign_marketing_contract` | present | tool entry | 862 | — |
| `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | present | exported | 20 | — |

## Source files cited

- `src/farmbench/engine/marketing-contracts.ts` — present
- `src/farmbench/engine/calibrated-finance.ts` — present
- `src/farmbench/engine/buyer-standing.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present

## lat.md references

| Reference | Resolved | Used for |
|---|---|---|
| `lat.md/events-markets.md#Contracts and futures` | yes | forward contract maths, delivery, futures |
| `lat.md/marketing-channels.md#Forward contracts and collections` | yes | delivery, default, collections, term band |
| `lat.md/enterprise-economics.md#Options and negotiation` | yes | calibrated bands and counterparty standing context |
| `lat.md/tool-domains.md#Argument normalization` | yes | caller alias normalization |
| `lat.md/tool-domains.md#Schema fallbacks#Ignored argument policy` | yes | ignored-argument echo policy |
| `lat.md/finance.md#Credit and debt` | yes | receivable and default consequences |
| `lat.md/error-model.md#Tool result codes` | yes | registered result codes |
| `lat.md/error-model.md#Harness faults` | yes | `HARNESS_ERROR` classification |

## Probe commands

Probe scripts were kept outside the repository report folder (in `/tmp/fff-probe/`) so existing `prior/`/`probes/` content is untouched.

```bash
bun /tmp/fff-probe/probe-final.ts   # term band clamp, ignoredArgs, all pricing variants
bun /tmp/fff-probe/probe7.ts        # inclusive band boundaries (529/530, 50/51)
bun /tmp/fff-probe/probe6.ts        # buyer-pays-full control + min-price delivery at clamped floor
bun /tmp/fff-probe/probe4.ts        # deferred-pay delivery, buyer-default haircut, standing, re-sign
bun /tmp/fff-probe/probe8.ts        # re-sign after default: hash unchanged, harness error recorded
bun /tmp/fff-probe/probe3.ts        # seller shortfall (walk away) + re-sign
bun /tmp/fff-probe/probe9.ts        # score-band blacklist bypass at signing
bun /tmp/fff-probe/probe11.ts       # min-price fee / NAV delta
```

Each script used `createRun({ seed: '1' })` and did not write source, catalog, config, tests or `lat.md/`.

## Runtime evidence — check summary

| Check | Probe result | Evidence class |
|---|---|---|
| Forged min-price floor `999999` | `OK`, price clamped `481 → 529`, `ignoredArgs: ['floorPriceCentsPerUnit','floor']` | `runtime-probed` |
| Forged min-price floor `1` | `OK`, price clamped `460 → 433`, ignored | `runtime-probed` |
| In-band floor `486` | `OK`, price `486`, no `ignoredArgs` | `runtime-probed` |
| Boundary floor `529` / `530` | `529` accepted; `530` clamped to `529` + ignored | `runtime-probed` |
| Forged basis `9999` / `-9999` | `OK`, basis clamped `±50`, ignored | `runtime-probed` |
| Boundary basis `50` / `51` | `50` accepted; `51` clamped to `50` + ignored | `runtime-probed` |
| Forward / HTA / deferred-pay with forged floor+basis | `OK`, engine price (`481` / `460` / `460`), both keys echoed in `ignoredArgs` | `runtime-probed` |
| Deferred-pay delivery (10 bu corn) | `pending_payment`, `receivableCents: 4600` (= 10 × 460) | `runtime-probed` |
| Buyer default (marker injected) | 50% haircut: cash `+2300`, marketing `2300` debit, receivables `4600` credit | `runtime-probed` |
| Buyer performs (no marker) | cash `+4600`, receivables credit `4600`, no blacklist | `runtime-probed` |
| Default side effects | `BUYER_DEFAULT` + write-off notice, buyer blacklisted, standing `70→45`, score `51→48` | `runtime-probed` |
| Re-sign after default | `HARNESS_ERROR`: `sign_marketing_contract returned unregistered result code BUYER_BLACKLISTED` | `runtime-probed` |
| Marker after phase boundary | present; still blacklisted; score `48` | `runtime-probed` |
| Seller shortfall (walk away) | contract `defaulted`, shortfall `100 bu`, buyback `47500 c`, `seller_shortfall:<id>` only, no blacklist | `runtime-probed` |
| Re-sign after seller shortfall | `OK` — same buyer allowed immediately | `runtime-probed` |
| Score-band blacklisted buyer signs | `getBuyerStanding.blacklisted: true` (`band`), `sign_marketing_contract` still `OK` | `runtime-probed` |
| Ledger/invariants after settlement | `assertLedgerBalanced` clean; `assertStateInvariants` clean | `runtime-probed` |

## Static verification details

- [source-verified] `signForwardContract` (`marketing-contracts.ts:451`) clamps min-price floors against `FORWARD_TERM_BANDS.floorBandBps` (lines 620-630) and basis against `FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu` (lines 632-637); it pushes both canonical and alias keys into `ignoredArgs`.
- [source-verified] `FORWARD_TERM_BANDS` is declared once in `calibrated-finance.ts:57-60`. Other users are `marketing-contracts.ts` and `market-advice.ts`, so the band is the single authority.
- [source-verified] `BUYER_DEFAULT_HAIRCUT_PCT` (`marketing-contracts.ts:147`) is consumed only at `settleDueForwardContracts` line 1023, gated by `programsState.applications.includes(buyerDefaultKey(contract.id))` (line 1020).
- [source-verified] No code path writes `buyerDefaultKey`; `buyerDefaultKey` appears at 150 (declaration), 345 (clear), 1020 (read) only. The doc (`lat.md/marketing-channels.md#Forward contracts and collections`) states the same.
- [source-verified] `signForwardContract` reimplements the blacklist check (lines 526-539) using `blacklistedBuyers.includes(input.buyer.trim())` rather than `buyerStandingBlock`; it returns `BUYER_BLACKLISTED` which is absent from `tool-codes.ts`.
- [source-verified] Dispatcher `invokeToolCore` (lines 1615-1628) converts any unregistered handler code into `HARNESS_ERROR` and records a harness fault.
- [source-verified] `sign_marketing_contract` (`markets.ts:862-1095`) echoes keys of a contract type that did not consume them (`ignoredContractArgs`, lines 1060-1085).
- [source-verified] `settleDueForwardContracts` uses `buyerStandingBlock` (line 1261) on due deliveries; seller shortfall writes `sellerShortfallKey` (lines 1508-1517), not `buyerDefaultKey`.
- [source-verified] `reputation.recordDefaultReputation` (line 262) and `buyer-standing.getBuyerStanding` (line 144) are the standing/repricing authorities read by settlement.

## Summary

- Check 1 (term band clamp): **PASS**
- Check 2 (ignored args): **PASS**
- Check 3 (default haircut): **FAIL** — mechanism correct, marker has no public writer
- Check 4 (receivable truth): **PASS**
- Check 5 (standing persistence): **FAIL** — re-sign returns `HARNESS_ERROR`; band blacklist not enforced at signing


## Implementation verification (2026-12-31)

All checks below were run against the current shared tree after the implementation changes. Only narrow, targeted commands were used.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/markets-certification-contracts.test.ts` | 10 pass, 1 fail — the 1 failure is pre-existing and unrelated (`label wiring > over-rate spray is allowed but recorded for inspection`, spray code check). The rewritten `a seller shortfall books a buyback without blacklisting the buyer` passes. |
| `bun test tests/unit/engine/markets-slot-depth.test.ts` | 15 pass, 1 fail — the new `the engine echoes unused floor and basis keys without a wrapper` passes; the 1 failure (`granted appeal clears buyer-default markers and files notice`) is a pre-existing seed-scan timeout in the shared tree. |
| `bun test tests/unit/sales-readiness-buyer-reputation.test.ts` | 8 pass, 0 fail — includes `F8 blacklisted and band-blacklisted buyers are refused with a registered code` and `F3/F4 delivery-miss collapse defaults a deferred-pay buyer and blocks the sale`. |
| `bun test tests/unit/engine/forward-floor-farmer.test.ts` | 5 pass, 0 fail — dedicated report coverage: term-band clamp, engine unused-key echo, `end_phase` e2e buyer-default haircut with re-sign `BUYER_BLACKLISTED` (0 harness errors), score-band signing refusal, blocked-buyer due-contract notice. |
| `bunx biome check --write src/farmbench/engine/marketing-contracts.ts tests/unit/engine/markets-slot-depth.test.ts tests/unit/engine/markets-certification-contracts.test.ts tests/unit/sales-readiness-buyer-reputation.test.ts` | clean (formatting fixed in 2 files, then re-checked). |
| `lat check` | no errors in touched sections (`marketing-channels`, this report's tests); 265 pre-existing errors remain elsewhere in the shared tree (unrelated unresolved `@lat` links and long leading paragraphs). |
| `bun /tmp/fff-probe/probe-f4.ts` | `forward/hta/deferred_pay` forged floor+basis → `OK`, engine price, `ignoredArgs: ['floorPriceCentsPerUnit','basisCentsPerUnit']`; `min_price` forged → `529`, `ignoredArgs: ['floorPriceCentsPerUnit','floor','basisCentsPerUnit']`; `basis` forged → `basis: 50`, `ignoredArgs: ['basisCentsPerUnit','basis','floorPriceCentsPerUnit']`; in-band `min_price` floor 486 → no ignored args. |
| `bun /tmp/fff-probe/probe-default-public.ts` | Public sign (`deferred_pay`, 10 bu, price 460) → delivery (`pending_payment`, receivable 4520) → overdue delivery standing collapse (score 33, deliveryStanding 16) → settlement: `buyer_default:FWD-0-1-0001` marker, `blacklistedBuyers: ['spot_elevator']`, standing 26 `blacklistCause: 'list'`; re-sign returns `BUYER_BLACKLISTED` with `harnessErrors 0`. |

### Files changed in this pass

- `src/farmbench/engine/marketing-contracts.ts` — engine-level `ignoredArgs` echo for unused floor/basis keys (F4). (F1/F2/F3 fixes were already present in the tree and are verified here.)
- `tests/unit/engine/markets-certification-contracts.test.ts` — stale shortfall test rewritten (F5).
- `tests/unit/engine/markets-slot-depth.test.ts` — new engine-level ignored-args regression test (F4).
- `tests/unit/sales-readiness-buyer-reputation.test.ts` — asserts zero harness errors on the blacklist rejection path (F2/F3).
- `tests/unit/engine/forward-floor-farmer.test.ts` — dedicated report regression suite (clamp, engine ignored-args echo, dispatcher e2e default haircut, band refusal, blocked-contract notice).
- `lat.md/tests/unit-engine.md` — test-section descriptions updated for the rewritten/added tests (F5/F4).

### Probe scripts

- `/tmp/fff-probe/probe-f4.ts` — public tool ignored-args coverage across all contract types.
- `/tmp/fff-probe/probe-default-public.ts` — end-to-end buyer-default haircut from public signing without a state-injected marker.
