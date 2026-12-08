# Findings and fixes

Ranked by severity.

---

## F19-1 (Medium) — Livestock auction/cull sale skips the blacklist block

- **Evidence class:** source-verified
- **File/symbol:** cull sale in `src/farmbench/tools/livestock/registry-livestock.ts`
  (`getBuyerStanding(state, 'livestock_buyer')` at line 2759; price built at
  2725-2745); absent `buyerStandingBlock` (defined `engine/buyer-standing.ts:148-155`)
- **Why:** every other examined sale outlet calls `buyerStandingBlock` before
  pricing (`market-channels.ts:436`, `markets-tool-sell-spot.ts:322`,
  `logistics.ts:1513`, `markets.ts:1315`). The cull sale reads the buyer's
  standing only to pick the auction commission band and then quotes and settles.
  A blacklisted `livestock_buyer` therefore receives a quoted sale instead of
  `BUYER_SUSPENDED`, defeating the structural refusal.
- **Exact fix:** immediately after resolving `buyerStanding` (line 2759), or
  before computing `priceCentsPerHead`, add:
  `const standingBlock = buyerStandingBlock(state, 'livestock_buyer');`
  `if (standingBlock !== null) return { state, code: standingBlock.code, data: { enablingTool: standingBlock.enablingTool } };`
  and import `buyerStandingBlock` from `../../engine/buyer-standing.ts`.
- **Positive regression:** with `livestock_buyer` blacklisted, the cull sale
  returns `BUYER_SUSPENDED` with `enablingTool: appeal_contract_default` and no
  head or cash moves.
- **Negative regression:** with normal standing, the sale settles and the
  commission band is unchanged.
- **Re-verified:** `registry-livestock.ts:2759` and `buyer-standing.ts:148-155`
  (source-verified); the comparative call sites at `market-channels.ts:436`,
  `markets-tool-sell-spot.ts:322`, `logistics.ts:1513` and `markets.ts:1315`
  are still current.
- **Improved fix:** the block must run before `priceCentsPerHead` is computed
  (`registry-livestock.ts:2740-2745`), not merely after the standing read at
  `:2759`, so a suspended buyer never has a quote built. Close the parallel
  live-head outlet too: `cull_livestock` (`animal-care.ts:1044`, after
  `liveHeadSaleGateBlock`) settles without any buyer-standing read. Regression
  scenarios: the original two, plus `cull_livestock` with a blacklisted
  `livestock_buyer` returns `BUYER_SUSPENDED` and moves no head or cash.

---

## F19-2 (Low) — Non-integer head is a harness fault, not a typed rejection

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`
  (lines 147-149); classifier `src/farmbench/tools/tool-codes.ts#classifyToolError`
  (lines 942-955)
- **Why:** a fractional or negative head throws a raw `RangeError`, which the
  boundary classifies as `HARNESS_ERROR` (`harness: true`). That fails the
  attempt as a programming fault instead of returning a typed, non-destructive
  agent rejection. Most handlers pre-validate with `Number.isSafeInteger`, so
  reachability depends on the caller, but the boundary behaviour is wrong for
  agent-controlled input.
- **Exact fix:** in `removeHeadAndValue`, throw `ToolInputError` (a
  `FarmBenchValidationError`) instead of `RangeError` for the caller-input
  checks (`head removal must be a non-negative integer`, `herd head is invalid`,
  `animal ids must be unique...`), or validate head as an integer in each handler
  before calling it.
- **Positive regression:** calling a live-head outlet with `head: 1.5` returns
  `VALIDATION_ERROR` with `harness: false` and no state change.
- **Negative regression:** an internal conservation failure still surfaces as a
  fault (that is a genuine programming error), and a valid integer sale is unchanged.
- **Re-verified:** `livestock-value.ts:147-149` and `tool-codes.ts:942-955`
  (source-verified); `classifyToolError` still documents raw `RangeError` as a
  harness fault.
- **Improved fix:** prefer boundary validation in the handler that accepts head
  (already the pattern at `markets.ts:1329` and `animal-care.ts:1009`) over
  changing `removeHeadAndValue`'s internal `RangeError` contract. If the engine
  check is kept, throw `ToolInputError` only for the caller-input branch
  (`livestock-value.ts:147-149`) and leave herd-state corruption
  (`:150-152`) as `RangeError`.

---

## F19-3 (Low) — Stale source-symbol references in the design docs

- **Evidence class:** source-verified
- **File/symbol:** `lat.md/scoring.md` cites
  `[[src/farmbench/engine/livestock-value.ts#apportionHead]]`, but `apportionHead`
  is module-local, not exported (`livestock-value.ts:61`); the prompt's
  `reputation.ts#buyerStanding` resolves to `apiary-quality.ts:497` instead.
- **Why:** a stale/mislocated symbol reference misleads readers and fails
  source-link validation.
- **Exact fix:** export `apportionHead` (or change the doc reference to the
  exported `removeHeadAndValue`), and point the `buyerStanding` reference at
  `engine/apiary-quality.ts#buyerStanding` (or at `engine/buyer-standing.ts#getBuyerStanding`
  for the sale authority).
- **Positive regression:** `lat check` resolves every named symbol.
- **Negative regression:** no runtime change; docs still point at the right owner.
- **Re-verified:** `apportionHead` is still module-local at
  `livestock-value.ts:61`; `apiary-quality.ts:497` is the apiary
  `buyerStanding` and `reputation.ts` has no `buyerStanding`.
- **Improved fix:** change `lat.md/scoring.md` to link
  `[[src/farmbench/engine/livestock-value.ts#removeHeadAndValue]]` (do not
  export an internal helper for a doc link) and point the prompt's
  `reputation.ts#buyerStanding` reference at
  `[[src/farmbench/engine/buyer-standing.ts#getBuyerStanding]]`. The apiary
  `buyerStanding` is a separate honey-contract authority, not the sale
  standing accessor.

---

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F19-1 | Confirmed (Medium); fix improved |
| F19-2 | Confirmed (Low); fix improved |
| F19-3 | Confirmed (Low); fix improved |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 0 new.
