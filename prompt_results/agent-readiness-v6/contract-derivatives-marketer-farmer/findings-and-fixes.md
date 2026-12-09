# Findings and fixes (V35)

Fixed setup: seed 42, current ruleset, `standard diversified farm`, 365 days.
Runtime: not re-probed. Counts after the enhancement pass: Critical 0, High 1,
Medium 1, Low 2.

## Resolved since prior audit

### V35-01 (resolved) — Repeated option settlement money-mint

- Evidence class: source-verified.
- File: `src/farmbench/tools/registry/advanced-systems.ts:902-907`;
  `src/farmbench/engine/options.ts:473-498`.
- Re-derived: a non-open position returns `ALREADY_SETTLED`, and
  `optionSettlementCashFlowCents` returns zero incremental cash when the
  position was already settled or the premium was already posted (expiry).
  Margin deposits settle once.
- Regression: settling the same `positionId` twice posts cash only once and the
  second call returns `ALREADY_SETTLED`.
- Re-verified: `settle_option` returns `ALREADY_SETTLED` when
  `position.status !== 'open'` (`advanced-systems.ts:902-907`) and
  `optionSettlementCashFlowCents` returns zero deltas for a non-open position
  (`options.ts:473-483`); margin release is `position.marginCents` posted once
  (`:491-497`). Still resolved (source-verified).

## Medium

### M1 (FB35-M1 / V35-02) — Physical-grain hedge constraint is not enforced

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/options.ts#openOptionPosition`,
  `src/farmbench/engine/options.ts#settleOptionPosition`,
  `src/farmbench/tools/registry/advanced-systems.ts:702-876`.
- Why: neither the engine nor the registry checks the farm's physical grain
  position, crop, or quantity against the option's `underlyingCropId`. The
  "pure hedge" rule is persona intent only, so a naked speculative position
  (or an oversized hedge) opens and settles exactly like a hedge. Given the
  margin call path (`postOptionMarginCalls` `src/farmbench/engine/market-system.ts:1888`)
  this is a solvency exposure, but it does not mint cash.
- Exact fix: in `openOptionPosition` (or the registry handler) require a
  matching unsold physical position of at least the option quantity for the
  contract's `underlying_crop_id` when the side is short, or add an explicit
  `speculative: true` acknowledgement with a higher margin; expose the check in
  the refusal data with the enabling tool.
- Positive regression: opening a hedge against an owned unsold lot succeeds;
  opening with no physical grain is refused with a named enabling tool.
- Negative regression: a speculative acknowledgement still opens but posts the
  higher maintenance margin.
- Re-verified: neither `openOptionPosition` (`options.ts:202-261`) nor
  `settleOptionPosition` (`:392-444`) reads inventory, and `open_option`
  (`advanced-systems.ts:702-876`) never checks an unsold lot against
  `contract.underlying_crop_id`; the only `underlyingCropId` use is the
  position field at `options.ts:244` (source-verified). Still open Medium.

## Low

### L1 (FB35-L1) — Caller expiry can bypass the contract's listed expiry

- Evidence class: source-verified.
- File/symbol: `open_option` `src/farmbench/tools/registry/advanced-systems.ts:735-745`;
  `openOptionPosition` `src/farmbench/engine/options.ts:202-234`.
- Why: `expiresYearIndex`/`expiresDay` default to the contract's `expiry_day` but
  a caller value is accepted and only checked for valid dates and
  expiry ≥ opening. An option can outlive its listed contract, and the longer
  `daysRemaining` feeds the premium/time-value math.
- Exact fix: clamp/reject expiry past `contract.expiry_day` in
  `openOptionPosition`.
- Positive regression: expiry within the contract is accepted.
- Negative regression: expiry after the contract is refused `VALIDATION_ERROR`.
- Re-verified: `openOptionPosition` only checks valid dates and that expiry is
  not before opening (`options.ts:206-234`), while the registry passes caller
  `expiresYearIndex`/`expiresDay` straight through and computes
  `daysRemaining` from them (`advanced-systems.ts:735-745`)
  (source-verified). Still Low.

### L2 (FB35-L2) — `floorPriceCentsPerUnit` is stored on plain options

- Evidence class: source-verified.
- File/symbol: `open_option` `advanced-systems.ts:708-772`;
  `OptionsPositionState.floorPriceCentsPerUnit` `options.ts:257-259`.
- Why: the floor is meaningful only for structured/min-price products, but it
  is accepted and persisted for any call/put, where no settlement code reads it
  (hidden state / misleading schema).
- Exact fix: accept the floor only for the structured contract kinds, or drop
  it from plain option settlement state.
- Positive regression: a min-price product records the floor.
- Negative regression: a plain call with a floor is refused or echoes it in
  `ignoredArgs`.
- Re-verified: the floor is persisted on any position
  (`options.ts:257-259`) and accepted by `open_option`
  (`advanced-systems.ts:708-710,764-772`); the only reader of a floor is
  `structuredMarketingPayoffCents`, which takes it as a parameter
  (`options.ts:522-535`), never from the position (source-verified). Still Low.

## New findings (enhancement pass)

### NEW-01 - High - caller-supplied option `positionId` is not checked for uniqueness

- Evidence: source-verified.
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts#open_option`
  (`:727-729`, `:858-862`);
  `src/farmbench/engine/state/invariants-advanced-systems.ts#assertOptionsPosition`
  (`:578-610`); `src/farmbench/tools/registry/advanced-systems.ts#settle_option`
  (`:896-907`).
- Why: `positionId` is accepted from the caller (`positionId` is a declared
  `open_option` fallback arg in `input-schema-fallbacks.ts:136-140`) and the new
  position is appended without checking the existing positions. The options
  invariant rejects duplicate ids (`ids.has(position.id)` at
  `invariants-advanced-systems.ts:584`), so a repeated id turns the next
  invariant sweep into a `TypeError` (state corruption / harness fault).
  `settle_option` resolves with `positions.find`, so the second position can
  never be settled and its margin stays locked, while the first id settles
  once. A caller can also collide with a *settled* position id.
- Exact fix: reject a `positionId` that already exists in
  `state.options.positions` with a specific code (or always generate the id
  server-side and ignore the caller value via `ignoredArgs`).
- Positive regression: opening twice with the same `positionId` is refused and
  the second premium/margin is not posted.
- Negative regression: two positions with distinct ids both settle exactly
  once and the invariant passes.

## Enhancement pass summary

| ID | Disposition | Evidence |
| --- | --- | --- |
| V35-01 | Confirmed resolved | `advanced-systems.ts:902-907`; `options.ts:473-498` |
| M1 (V35-02) | Confirmed (Medium) | `options.ts:202-261,392-444`; `advanced-systems.ts:702-876` |
| L1 | Confirmed (Low) | `options.ts:206-234`; `advanced-systems.ts:735-745` |
| L2 | Confirmed (Low) | `options.ts:257-259,522-535`; `advanced-systems.ts:708-710,764-772` |
| NEW-01 | New (High) | `advanced-systems.ts:727-729,858-862,896-907`; `invariants-advanced-systems.ts:578-610` |

Counts: 3 confirmed, 0 corrected, 0 invalidated, 1 new. No proposed fix was
wrong as written; NEW-01's fix (server-side ids or a uniqueness check) is
independent of L1 (expiry clamp) and L2 (floor schema), and applying it does not
regress option settlement.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-OPT-FLOOR` - Floor price not stored on plain options. Source: `tools/registry/advanced-systems.ts; engine/options.ts`. Test: `tests/unit/tools/enh-option-floor.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
