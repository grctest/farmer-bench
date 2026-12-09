# Findings and fixes

Ranked by severity. Fixed setup: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime not re-probed.

---

## F1 (Medium) Buyer-default haircut is unreachable: no writer creates the marker

- Id: F1
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
  (836-841) reads `buyerDefaultKey(contract.id)`; `#buyerDefaultKey` (151-153);
  `#clearBuyerDefaultMarkers` (301-313) only removes it. No caller of
  `buyerDefaultKey` appends the marker anywhere under `src/farmbench`
  (`observe-views.ts:1382-1388` only reads it).
- Why: The prompt expects a permanent buyer-default haircut. The settlement
  applies `BUYER_DEFAULT_HAIRCUT_PCT` only when `programsState.applications`
  already contains `buyer_default:<contractId>`, but nothing in the engine
  writes that string. The default branch (haircut, blacklist, standing hit,
  collection booking) at `:894-969` therefore never runs from a normal run, so
  the deferred-pay receivable is always paid in full and the buyer is never
  blacklisted by this path. A test that seeds the marker would pass while real
  play cannot reach it.
- Exact fix: when a deferred-pay buyer fails to pay (or when the buyer-default
  event is decided), append `buyerDefaultKey(contract.id)` to
  `programsState.applications` in the same transition that flips the contract
  to defaulted, then let `settleDueForwardContracts` apply the haircut. Keep
  `clearBuyerDefaultMarkers` as the appeal-side remover.
- Positive regression: a deferred-pay contract whose buyer defaults posts the
  50% haircut, a `BUYER_DEFAULT` notice and a blacklist entry.
  Negative regression: a non-defaulted deferred-pay contract pays the full
  receivable and pays no haircut.
- Re-verified: `src/farmbench/engine/marketing-contracts.ts:836-841` reads the
  marker and `:894-969` is the only default branch (source-verified). Repo-wide
  grep for `buyer_default` finds only `clearBuyerDefaultMarkers`
  (`:301-313`), reads at `:837` and `observe-views.ts:1382-1388`, and test
  seeds (`tests/unit/fail-closed-evidence.test.ts:111`); no production writer.
- Fix assessment: valid in direction, needs improvement on the trigger - no
  code currently decides "the buyer failed to pay", so appending the marker
  needs a defined transition to attach to.
- Improved fix: define the buyer-default trigger first (e.g. the deferred-pay
  payment day passes with the buyer unable or unwilling to pay, or a recorded
  regulator/event action), then in that single transition append
  `buyerDefaultKey(contract.id)` to `programsState.applications` *and* set the
  contract's defaulted status/blacklist, with an invariant that a defaulted
  deferred-pay contract carries the marker. Keep `clearBuyerDefaultMarkers` as
  the appeal-side remover so the documented permanence is "until a granted
  appeal". Positive regression: a seeded buyer-default transition produces the
  haircut, notice and blacklist. Negative regression: a paid deferred-pay
  contract keeps no marker and no haircut.

---

## F2 (Low) Stale reference: `reputation.ts#buyerStanding` does not exist

- Id: F2
- Severity: Low
- Evidence class: source-verified
- File/symbol: prompt cites `src/farmbench/engine/reputation.ts#buyerStanding`;
  the symbol is `src/farmbench/engine/apiary-quality.ts#buyerStanding` (497),
  and the sale-side standing authority is `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`
  (100-145; the sale block `buyerStandingBlock` is at 148-155). `reputation.ts` holds the per-counterparty reputation graph
  (`reputation.ts:1-60`).
- Why: A reader following the prompt lands in a file that has no such symbol.
- Exact fix: update the prompt/reference to `buyer-standing.ts#getBuyerStanding`
  (sale standing) or `apiary-quality.ts#buyerStanding` (honey buyer standing).
- Positive regression: `lat check`/grep resolves the cited symbol.
  Negative regression: n/a.
- Re-verified: `src/farmbench/engine/reputation.ts` exports the counterparty
  reputation graph but no `buyerStanding`; the honey-buyer symbol is
  `src/farmbench/engine/apiary-quality.ts:497`, and the sale-side gate is
  `src/farmbench/engine/buyer-standing.ts:100,148` (source-verified).

---

## F3 (Low) Floor/basis arguments on non-matching contract types are dropped silently

- Id: F3
- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/markets.ts` (551-593);
  `src/farmbench/engine/marketing-contracts.ts` (541-590).
- Why: The tool forwards `floorPriceCentsPerUnit` only when `type === 'min_price'`
  and `basisCentsPerUnit` only when `type === 'basis'`. If an agent passes an
  extreme floor or basis on a plain `forward`/`deferred_pay`/`hta` contract,
  the value is discarded and never echoed in `ignoredArgs`, so the agent is not
  told its term was ignored. The engine correctly applies the engine quote, so
  no money is minted, but the prompt's "out-of-band values must appear in
  `ignoredArgs`" expectation is unmet for those types.
- Exact fix: in the markets handler, when `floorValue`/`basisValue` is present
  but the type does not consume it, add the key to the returned `ignoredArgs`
  (or reject with `VALIDATION_ERROR` naming the supported type).
- Positive regression: `forward` + `floorPriceCentsPerUnit` returns the engine
  price with `ignoredArgs: ['floorPriceCentsPerUnit']`. Negative regression:
  `min_price` + in-band floor applies it with no `ignoredArgs`.
- Re-verified: `src/farmbench/tools/registry/markets.ts:551-552,586-593`
  forwards floor only for `min_price` and basis only for `basis`;
  `src/farmbench/engine/marketing-contracts.ts:541-590` echoes only clamped
  consumed values. `REJECTED_PRICE_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts:332-342`) does not contain
  `floorPriceCentsPerUnit`/`basisCentsPerUnit`, so the dispatcher's
  `assertSourceDerivedArgs` cannot echo them either (source-verified).

---

## Summary

Critical 0 · High 0 · Medium 1 · Low 2.

## Enhancement pass summary

- F1 - Confirmed (Medium); fix improved with an explicit trigger and invariant.
- F2 - Confirmed (Low).
- F3 - Confirmed (Low).
- New findings: none.

Counts: confirmed 3, corrected 0, invalidated 0, new 0.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-OPT-FLOOR` - Floor price not stored on plain options. Source: `tools/registry/advanced-systems.ts; engine/options.ts`. Test: `tests/unit/tools/enh-option-floor.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
