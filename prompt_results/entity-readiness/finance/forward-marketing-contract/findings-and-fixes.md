# Forward marketing contract - findings and fixes

Counts (enhanced): **Critical 0, High 0, Medium 4, Low 3.** Original counts: Critical 0, High 0, Medium 3, Low 3. Source-verified against current `src/`. Runtime not re-probed.

---

## FWD-A1 - Caller base price is used when the engine spot quote is zero

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/marketing-contracts.ts:528-529` (`marketPrice(...) || input.basePriceCentsPerUnit`), consumed by `priceCentsPerUnit` at `:542-579`.
- **Why it matters:** The contract's economics can be set by a caller-supplied price whenever the market has no quote. That is exactly the caller-controlled price the audit must exclude.
- **Exact fix:** If `marketPrice(market, marketCropId) <= 0`, return `{ code: 'NO_MARKET_QUOTE' }`. Keep `basePriceCentsPerUnit` only as a reference recorded in `ignoredArgs`, and always derive the offer from the engine spot.
- **Positive regression:** Sign a contract for a crop with a live quote and a wildly different caller `basePriceCentsPerUnit`; assert the stored price equals the engine-derived offer and `ignoredArgs` includes the caller value.
- **Negative regression:** With a zero market quote, assert no contract is created and the code is `NO_MARKET_QUOTE`.

Re-verified with corrected scope: `engine/marketing-contracts.ts:528-529`, `tools/registry/markets.ts:558-564` (source-verified) - the seam is real, but the public `sign_contract` tool always passes the catalog base price (`crop.base_price.amount_cents`), so an agent cannot forge it through the dispatcher. The caller-controlled path is reachable only by direct engine/API callers of `signForwardContract` (exported at `public/engine.ts:815`, `public/engine-finance.ts:179`). The finding stands at the engine trust boundary; the "agent can set it" framing is corrected.

---

## FWD-A2 - A due contract with a blacklisted buyer is silently skipped forever

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/marketing-contracts.ts:1075-1077`.
- **Why it matters:** The contract stays `open` and overdue with no notice, no enabling tool and no status change. The agent sees a stuck contract with no recovery path, and the delivery deadline keeps alarming.
- **Exact fix:** Replace the bare `continue` with a persisted notice (e.g. `CONTRACT_BUYER_BLOCKED`) that includes `enablingTool: 'appeal_contract_default'`, and either mark the contract `pending_buyer_resolution` or record the blocked state on the contract. Add a deadline entry pointing at the appeal tool.
- **Positive regression:** Blacklist a buyer with an open due contract; assert a notice with the appeal tool is created once and the deadline wall discloses it; appeal and assert settlement resumes.
- **Negative regression:** A non-blacklisted due contract must settle with no blocked notice.

Re-verified: `engine/marketing-contracts.ts:1073-1077`, `engine/buyer-standing.ts:147-155` (source-verified) - the skip is now keyed by `buyerStandingBlock` (blacklisted reputation band **or** explicit blacklist), still a bare `continue`. Scope note: the block is broader than a literal blacklist entry; the finding's conclusion is unchanged.

---

## FWD-A3 - `get_contract_terms` over-returns when a contract id is supplied

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/quotes.ts:716-721`.
- **Why it matters:** `contractId.length === 0 || contract.id === contractId || contract.status === 'open'` returns the requested contract **and every open contract**. A targeted query misleads the agent about which terms belong to the id.
- **Exact fix:** `contractId.length === 0 ? contracts : contracts.filter(c => c.id === contractId)`.
- **Positive regression:** With two open contracts, request one id; assert exactly one row is returned.
- **Negative regression:** With no id, assert all contracts (including settled ones when requested) are returned as before.

Re-verified: `tools/registry/quotes.ts:716-721` (source-verified) - the id filter is unchanged; the sibling `get_contract_settlement` uses the correct filter (`:772-774`), which shows the intended shape.

---

## FWD-L1 - Prompt attributes default settlement to `CONTRACT_FALLBACK_FACTOR`

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/marketing-contracts.ts:1334-1368` (default uses `forwardDefaultOutcome`); `src/farmbench/engine/timing-curves.ts:1111`, `:1137` (0.8 is the no-contract sale/harvest fallback).
- **Why it matters:** Documentation drift can send an auditor to the wrong symbol.
- **Exact fix:** Update the prompt/design note to cite `forwardDefaultOutcome` for default and `contractSaleMode`/`CONTRACT_FALLBACK_FACTOR` for the no-contract fallback.
- **Positive regression:** A test asserting the default penalty uses contracted vs spot price.
- **Negative regression:** A no-contract sale still uses 0.8.

Re-verified: `engine/marketing-contracts.ts:1337-1342` (`forwardDefaultOutcome`), `engine/timing-curves.ts:1111`, `:1137` (source-verified) - the 0.8 factor remains the no-contract sale/harvest fallback, not the default penalty.

---

## FWD-L2 - Settlement helper attribution is stale

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** defined at `src/farmbench/engine/specialty-contracts.ts:207`, re-exported at `src/farmbench/engine/market-sale-paths.ts:338`.
- **Why it matters:** The prompt cites `market-sale-paths.ts#contractSettlementCents`; the definition lives elsewhere. Informational only.
- **Exact fix:** Cite the defining module in the prompt and keep the re-export documented.
- **Positive regression:** `lat check`/type test resolves the symbol at the defining path.
- **Negative regression:** Re-export remains importable from `market-sale-paths`.

Re-verified: `engine/specialty-contracts.ts:207`, `engine/market-sale-paths.ts:338` (source-verified) - definition and re-export are unchanged.

---

## FWD-L3 - Prior caveats FWD-01/FWD-02 do not reproduce

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/quotes.ts:723-730` (per-crop spot), `:735-744` (state-derived force majeure).
- **Why it matters:** Re-reporting them as open would be wrong; leaving them unmentioned hides that they were checked.
- **Exact fix:** Mark FWD-01/FWD-02 resolved in the remediation notes.
- **Positive regression:** A row for a non-corn contract shows that crop's spot.
- **Negative regression:** Force majeure remains false when state says not filed.

Re-verified: `tools/registry/quotes.ts:723-730`, `:735-744` (source-verified) - each row prices off `contract.cropId` and the claim reads `state.forceMajeure` plus persisted inspection evidence; neither earlier caveat reproduces.

---

## New findings (enhancement pass)

## NEW-01 - Buyer receiving capacity is self-attested by the caller

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/markets.ts:553`, `:571-573` (passes `input['capacityBu'] ?? input['capacity']` into signing); `src/farmbench/engine/marketing-contracts.ts:440-464` (checks quantity against the caller value); comparator authority `src/farmbench/tools/registry/logistics.ts:181-187`, `:686` (`receivingCapacityBu(context?.catalog, dest)`).
- **Why it matters:** The stage-2 capacity gate is only as strong as a number the agent itself supplies. Omitting `capacityBu` skips the check entirely, and passing a large value accepts any quantity, so the gate cannot represent the elevator's real receiving limit. The same buyers' capacity is engine-owned in the logistics path, so two tools disagree about the same physical constraint.
- **Exact fix:** Drop `capacityBu`/`capacity` from the signing schema (or record it in `ignoredArgs`) and derive the limit from the catalog via `receivingCapacityBu(context?.catalog, channel.id)` in the `sign_contract` handler, passing it as a required engine input. If a per-buyer override is intended, source it from the buyer's catalog record, not from tool args.
- **Positive regression:** Sign a quantity above the catalog receiving capacity for that elevator -> `CAPACITY_EXCEEDED` with the catalog capacity in the data, regardless of any caller-supplied `capacityBu`.
- **Negative regression:** A quantity within catalog capacity signs normally; a caller-supplied `capacityBu` appears in `ignoredArgs` and does not change the outcome.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| FWD-A1 | Corrected - scope: engine trust boundary only; the public tool passes the catalog base price |
| FWD-A2 | Confirmed - Medium; skip at `marketing-contracts.ts:1077` is keyed by `buyerStandingBlock`, still silent |
| FWD-A3 | Confirmed - Medium; id filter still wrong at `quotes.ts:716-721` |
| FWD-L1 | Confirmed - Low; default uses `forwardDefaultOutcome`, 0.8 is the no-contract fallback |
| FWD-L2 | Confirmed - Low; definition in `specialty-contracts.ts:207`, re-export at `market-sale-paths.ts:338` |
| FWD-L3 | Confirmed - Low; FWD-01/FWD-02 still do not reproduce |
| NEW-01 | New - Medium; capacity gate is caller-self-attested |

Counts: 5 confirmed, 1 corrected, 0 invalidated, 1 new.
