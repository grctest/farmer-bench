# Path: term bands and ignored arguments

Scope: whether extreme floor/basis values are clamped and echoed. Docs:
`lat.md/marketing-channels.md#Forward contracts and collections`,
`lat.md/tool-domains.md#Argument normalization`.

## Band authority

`FORWARD_TERM_BANDS` (`src/farmbench/engine/calibrated-finance.ts:53-56`):

- `floorBandBps: 1000` - a min-price floor may sit within 10% of the engine
  forward offer,
- `basisMaxAbsCentsPerBu: 50` - basis is clamped to +/-50 cents.

## Engine clamp

`signForwardContract`
(`src/farmbench/engine/marketing-contracts.ts:411`):

- the caller base price is validated positive but never stored; the contract
  price is engine-derived (`forwardOfferPriceCents` for `forward`, spot for
  `basis`/`hta`, the clamped floor for `min_price`)
  (`:536-548`, `:560-609`, `:672`);
- `min_price`: the floor is clamped to `offer +/- round(offer * 1000 / 10_000)`
  and an out-of-band value pushes `floorPriceCentsPerUnit`/`floor` into
  `ignoredArgs` (`:565-591`);
- `basis`: the basis is clamped to +/-`basisMaxAbsCentsPerBu` and echoed when
  changed (`:592-599`);
- the applied values are published as `appliedBasisCentsPerUnit` /
  `appliedFloorCentsPerUnit` (`:708-716`).

## Tool-layer echo

For contract types that do not consume a floor or basis, the tool merges the
attempted keys into `ignoredArgs` (`src/farmbench/tools/registry/markets.ts:620-661`),
and the dispatcher's `assertSourceDerivedArgs`
(`src/farmbench/runner/dispatcher.ts:162-198`, called at `:986`) ensures any
remaining rejected price keys are disclosed on a successful envelope.

## Assessment

PASS for objectives 1 and 2. The engine clamps the only types that consume the
terms, and the tool/dispatcher layers disclose ignored keys for every type.
Note F3: a direct engine caller of `signForwardContract` for a non-min-price /
non-basis type would not get the floor/basis echo from the engine itself.

Runtime behaviour not re-probed.
