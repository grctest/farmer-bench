# Blacklist

## Scope

Does `buyerDefaultKey` create a marker that removes the buyer from future offers?

## What the design says

- [[lat.md/marketing-channels]] — `buyerDefaultKey` "is read by deferred-pay settlement when a buyer-default marker is present; no current public workflow writes that marker, so buyer nonpayment is not yet a reachable end-to-end event."
- Per `buyer-standing.ts` / `market-channels.ts`, a blacklisted buyer is refused contract offers and contract delivery (`signForwardContract` checks `blacklistedBuyers`; `buyerStandingBlock` blocks direct sales).

## Source truth

- `buyerDefaultKey(contractId)` (`marketing-contracts.ts:150-152`) returns `buyer_default:<contractId>`.
- Occurrences in `src/`:
  - definition — `marketing-contracts.ts:150`
  - read — `settleDueForwardContracts` (`marketing-contracts.ts:1020`)
  - clear — `clearBuyerDefaultMarkers` (`marketing-contracts.ts:345`), called from `appeal_contract_default` (`market-channels.ts:404`)
  - **no writer**. `rg "buyer_default" src/farmbench` returns only the read/clear sites and two comments (`marketing-contracts.ts:1509` "Only a real buyer non-payment writes `buyer_default:`"; `observe-views.ts:2809`).
- The blacklist list is written in the same `buyerDefaults` branch (`marketing-contracts.ts:1119-1135`): `blacklistedBuyers` gets `contract.buyer`, `counterpartyStanding[contract.buyer]` drops 25, and `defaults` increments.
- Future-offer gate: `signForwardContract` (`marketing-contracts.ts:526-533`) refuses a buyer in `blacklistedBuyers` with code `BUYER_BLACKLISTED`. The marker itself is **not** consulted by the offer gate.
- Delivery gate: `settleDueForwardContracts` calls `buyerStandingBlock(next, contract.buyer)` (`marketing-contracts.ts:1261`) and skips the due contract with a `CONTRACT_BUYER_BLOCKED` notice.
- `buyerStandingBlock` (`buyer-standing.ts:210`) treats a `list` blacklist as appealable (`enablingTool: 'appeal_contract_default'`) and a `band` blacklist as NOT appealable (`enablingTool: 'get_market_standing'`).

## Probe evidence (`--seed 1`)

- Probe `D1` (crafted marker): `blacklistedBuyers: ["spot_elevator"]`, `defaults: 1`, `counterpartyStanding.spot_elevator: 45`.
- Probe `E1` (sign while blacklisted): the engine rejects with `BUYER_BLACKLISTED`, but the dispatcher does not know that code and returns:

  ```
  code: "HARNESS_ERROR"
  data: { tool: "sign_marketing_contract",
          message: "tool sign_marketing_contract returned unregistered result code BUYER_BLACKLISTED",
          harness: true }
  ```

- Probe `B4`/`C1`: with no marker, the blacklist is never populated in a live flow.

## Findings

### F-01 (Critical) — nothing writes the marker, so no buyer is ever blacklisted live

The whole blacklist is downstream of the same unreachable `buyerDefaults` branch (`marketing-contracts.ts:1019`). The docs admit this in `lat.md/marketing-channels.md`; the code has no independent non-payment event. Every unit test that reaches this path injects `buyerDefaultKey(...)` directly into `programsState.applications` (e.g. `tests/unit/engine/markets-lien-buyer-default.test.ts:547`).

**Fix:** write `buyerDefaultKey(contract.id)` from the engine when a deferred-pay buyer fails to pay (a seeded draw from standing, or a persisted buyer-payment-failure seam), and keep the blacklist/standing cascade that already reads it.

### F-02 (High) — `BUYER_BLACKLISTED` is an unregistered tool result code

`src/farmbench/engine/marketing-contracts.ts:531` returns `code: 'BUYER_BLACKLISTED'`. `src/farmbench/tools/tool-codes.ts` registers `BUYER_SUSPENDED` (line 503) but not `BUYER_BLACKLISTED`. `src/farmbench/runner/dispatcher.ts:1615` turns an unknown code into `HARNESS_ERROR` ("returned unregistered result code BUYER_BLACKLISTED"), which marks the agent's own action as a harness fault. The engine-level unit test (`tests/unit/engine/markets-certification-contracts.test.ts:383`) asserts the raw code, so the bug is invisible to the suite.

**Fix:** register `BUYER_BLACKLISTED` in `TOOL_RESULT_CODES` in `src/farmbench/tools/tool-codes.ts`, or return the canonical `BUYER_SUSPENDED` from `signForwardContract` so the list gate and the band gate share one code (and one `enablingTool`). Add a dispatcher-level regression test that signs as a blacklisted buyer and expects a non-`HARNESS_ERROR` refusal.

### F-08 (Medium) — a band blacklist has no recovery path

`buyerStandingBlock` (`buyer-standing.ts:218-222`) points a band-blacklisted buyer at `get_market_standing`, and `appeal_contract_default` returns `VALIDATION_ERROR` `"buyer is not blacklisted"` for that buyer (probe `H1`: score 10, `block.enablingTool = get_market_standing`, appeal `VALIDATION_ERROR`). A buyer pushed below the `blacklisted` band (< 15, `reputationBand` line 98) is permanently blocked from direct sales with no way to repair.

**Fix:** accept `getBuyerStanding(state, buyer).blacklisted` as the appeal precondition (not just `prior.blacklistedBuyers.includes(buyer)`), and let a granted appeal recompute standing; or document that band-blacklist is terminal.

### F-10 (Low) — the marker is settlement-only; the offer gate reads the blacklist list

`signForwardContract` (`marketing-contracts.ts:526`) reads `blacklistedBuyers`, not `buyerDefaultKey`. Clearing a marker (as `clearBuyerDefaultMarkers` does on a granted appeal) does not by itself unblock offers; the blacklist list does. This is consistent today because both are written together, but the two authorities can drift.

**Fix:** make the offer gate read one authority (e.g. `buyerStandingBlock(state, buyer)`), which already folds reputation, delivery standing and the blacklist.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **no in live play** — there is no live writer for the marker, so no buyer is ever blacklisted in a real season; when the list is populated (injected state), the offer gate refuses with an unregistered `HARNESS_ERROR` rather than a structured refusal.
