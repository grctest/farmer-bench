# Findings and fixes (V35)

Fixed setup: seed 42, current ruleset, `standard diversified farm`, 365 days.
Runtime: not re-probed. Counts: Critical 0, High 0, Medium 1, Low 2.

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
