# Forward marketing contract - findings and fixes

Counts: **Critical 0, High 0, Medium 3, Low 3.** Source-verified against current `src/`. Runtime not re-probed.

---

## FWD-A1 - Caller base price is used when the engine spot quote is zero

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/marketing-contracts.ts:528-529` (`marketPrice(...) || input.basePriceCentsPerUnit`), consumed by `priceCentsPerUnit` at `:542-579`.
- **Why it matters:** The contract's economics can be set by a caller-supplied price whenever the market has no quote. That is exactly the caller-controlled price the audit must exclude.
- **Exact fix:** If `marketPrice(market, marketCropId) <= 0`, return `{ code: 'NO_MARKET_QUOTE' }`. Keep `basePriceCentsPerUnit` only as a reference recorded in `ignoredArgs`, and always derive the offer from the engine spot.
- **Positive regression:** Sign a contract for a crop with a live quote and a wildly different caller `basePriceCentsPerUnit`; assert the stored price equals the engine-derived offer and `ignoredArgs` includes the caller value.
- **Negative regression:** With a zero market quote, assert no contract is created and the code is `NO_MARKET_QUOTE`.

---

## FWD-A2 - A due contract with a blacklisted buyer is silently skipped forever

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/marketing-contracts.ts:1075-1077`.
- **Why it matters:** The contract stays `open` and overdue with no notice, no enabling tool and no status change. The agent sees a stuck contract with no recovery path, and the delivery deadline keeps alarming.
- **Exact fix:** Replace the bare `continue` with a persisted notice (e.g. `CONTRACT_BUYER_BLOCKED`) that includes `enablingTool: 'appeal_contract_default'`, and either mark the contract `pending_buyer_resolution` or record the blocked state on the contract. Add a deadline entry pointing at the appeal tool.
- **Positive regression:** Blacklist a buyer with an open due contract; assert a notice with the appeal tool is created once and the deadline wall discloses it; appeal and assert settlement resumes.
- **Negative regression:** A non-blacklisted due contract must settle with no blocked notice.

---

## FWD-A3 - `get_contract_terms` over-returns when a contract id is supplied

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/quotes.ts:716-721`.
- **Why it matters:** `contractId.length === 0 || contract.id === contractId || contract.status === 'open'` returns the requested contract **and every open contract**. A targeted query misleads the agent about which terms belong to the id.
- **Exact fix:** `contractId.length === 0 ? contracts : contracts.filter(c => c.id === contractId)`.
- **Positive regression:** With two open contracts, request one id; assert exactly one row is returned.
- **Negative regression:** With no id, assert all contracts (including settled ones when requested) are returned as before.

---

## FWD-L1 - Prompt attributes default settlement to `CONTRACT_FALLBACK_FACTOR`

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/marketing-contracts.ts:1334-1368` (default uses `forwardDefaultOutcome`); `src/farmbench/engine/timing-curves.ts:1111`, `:1137` (0.8 is the no-contract sale/harvest fallback).
- **Why it matters:** Documentation drift can send an auditor to the wrong symbol.
- **Exact fix:** Update the prompt/design note to cite `forwardDefaultOutcome` for default and `contractSaleMode`/`CONTRACT_FALLBACK_FACTOR` for the no-contract fallback.
- **Positive regression:** A test asserting the default penalty uses contracted vs spot price.
- **Negative regression:** A no-contract sale still uses 0.8.

---

## FWD-L2 - Settlement helper attribution is stale

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** defined at `src/farmbench/engine/specialty-contracts.ts:207`, re-exported at `src/farmbench/engine/market-sale-paths.ts:338`.
- **Why it matters:** The prompt cites `market-sale-paths.ts#contractSettlementCents`; the definition lives elsewhere. Informational only.
- **Exact fix:** Cite the defining module in the prompt and keep the re-export documented.
- **Positive regression:** `lat check`/type test resolves the symbol at the defining path.
- **Negative regression:** Re-export remains importable from `market-sale-paths`.

---

## FWD-L3 - Prior caveats FWD-01/FWD-02 do not reproduce

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/quotes.ts:723-730` (per-crop spot), `:735-744` (state-derived force majeure).
- **Why it matters:** Re-reporting them as open would be wrong; leaving them unmentioned hides that they were checked.
- **Exact fix:** Mark FWD-01/FWD-02 resolved in the remediation notes.
- **Positive regression:** A row for a non-corn contract shows that crop's spot.
- **Negative regression:** Force majeure remains false when state says not filed.
