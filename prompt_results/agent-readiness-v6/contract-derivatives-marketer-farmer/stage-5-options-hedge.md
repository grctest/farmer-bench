# Stage 5 — Options hedge (contract and derivatives marketer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Not functional.**

Catalog contract/side/quantity/strike validation, premium/margin, engine-marked intrinsic/time value, exercise/expiry, margin release and Night mark/margin calls are source-present — but a caller-reachable money mint at settlement (V35-01, Critical) and the unenforced hedge constraint (V35-02, Medium) make this stage non-functional.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `open_option` (`*`) / `settle_option` (`*`) | `advanced-systems.ts:673` / `:860-988` | source-verified |
| Position open / premium / margin | `options.ts#openOptionPosition:201` / `#optionPremiumCentsPerUnit:136` / `#optionMarginCents:186` | source-verified |
| Settlement cash path | `options.ts#settleOptionPosition:390-405` / `#optionSettlementCashFlowCents:469-487` | source-verified |
| Night mark/margin | `market-system.ts#markOptionsToMarket:1540` / `#postOptionMarginCalls:1575` / `#futuresSettlementEntries:918` | source-verified |
| Hedge gate | absent (`advanced-systems.ts:685-745`) | source-verified |

## Complete trace

- **Public tool/action & schema:** `open_option`/`settle_option` with input schemas; caller underlying price/exercise ignored via `ignoredArgs` (`:868,888-897`) — that guard works.
- **Registration & availability:** `advanced-systems.ts#advancedSystemsToolEntries`, `phase:'*'`.
- **Handler:** `settle_option` resolves `positionId` only (`:876-881`), does not check `status !== 'open'`, then posts `marginReleaseCents` (`:946-964`) even for non-open shorts. **V35-01.**
- **Engine mutation:** settled record replaces position but retains `marginCents` (`options.ts:418-435`), enabling repeat posting.
- **Scheduler/Night caller:** `markOptionsToMarket`/`postOptionMarginCalls` operate on open positions.
- **Persisted state/invariants:** ledger posting count grows on each repeat call; state corruption.
- **Observation/alert:** `get_options` discloses positions but no hedge-exposure field. **V35-02.**
- **Ledger/NAV settlement:** second settlement posts cash and margin release without a corresponding position change — money mint.
- **Exact source symbols:** `advanced-systems.ts#settleOptionTool`, `options.ts#settleOptionPosition/#optionSettlementCashFlowCents`, `options.ts#openOptionPosition`.

**Findings:** V35-01 (Critical, money mint/state corruption), V35-02 (Medium, hedge constraint unenforced). This stage cannot be called functional in current source.
