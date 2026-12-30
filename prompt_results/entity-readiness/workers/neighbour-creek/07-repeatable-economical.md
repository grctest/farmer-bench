# Stage 7 — Repeatable and economical

## Scope

Reconcile a fixed-seed year of interactions with `neighbour-creek` through the price/term change and
reputation movement, check a second season preserves standing, and report technical support and
economics separately.

## Fixed protocol recorded

- Seed `farmbench`, ruleset `standard` (`state.configId`), opening default (`buildStartingState`),
  horizon 365 days. **No runtime probe was run**; all figures below are source-derived arithmetic.

## Economic effects of `neighbour-creek`'s standing (source-verified)

| Channel | Formula | Default enabled? |
|---|---|---|
| NAV conduct bucket | `(standing - 50) * 400 cents` per neighbour (`scoring.ts:440,677`); donations neutralised | **yes**, every scored run |
| Drift complaint debit | `complaintStandingDelta('drift', m) = -max(1, round(12 * 0.5 * clamp(m,0.5,1.5)))` → **3..9 points** (`community.ts:170-185`, event band 0.25..0.75 midpoint 0.5) → **-$12..-$36 NAV** | yes, on spray settlement |
| Filed complaint debit | same formula with caller magnitude (default 1) → **-6 points → -$24 NAV** | yes, `file_complaint` |
| Mitigation | `respond_to_complaint` costs `max(100, |debit|*100)` cents to `repairs` and restores `min(12, debit)` points → e.g. debit 6: pay $6, recover $24 NAV (net +$18) | yes |
| Spray ticket pricing | `sprayStandingMultiplier = communityStandingMultiplier(nearestSensitiveNeighbour.standing)` applied to the chemistry value (`crop-operations.ts:947-949`) | **opt-in**: `sprayStandingPricingEnabled` (`run-config.ts:342-345`, CLI `--spray-standing-pricing`) |
| Agritourism revenue | `offering.pricePerHeadCents * heads * communityStandingMultiplier(averageCommunityStanding)` — a shared average, not creek-specific | yes, only if agritourism is used |

So in a default run the only *direct* economics of the water body's standing is the NAV conduct
bucket; a spray complaint against `neighbour-creek` lowers NAV and (optionally) a mitigation
restores it at a net benefit if the agent responds. There is no priced trade or lease with a water
body (`NC-M2`).

## Second-season persistence

- No reset path exists for `state.neighbours[].standing`; the tick never rewrites it; the invariant
  allows any 0..100 standing. Therefore a second 365-day season reads the first season's end
  standing. This is **source-derived, not runtime-probed**.
- The `neighbour:neighbour-creek` reputation record is likewise persisted and not reset.

## Repeatability / guard paths

- Duplicate complaint (`file_complaint` same kind/magnitude/neighbour/day) → `replayed: true`, no
  second debit.
- Duplicate drift notice (`NOTICE-SPRAY-DRIFT-<order>-<neighbour>`) → skipped before filing.
- Replaying `respond_to_complaint` after the record is consumed → `UNKNOWN_NOTICE`.
- Standing at the 0 or 100 boundary is clamped before both stores are written; repeated complaints
  stop moving the row rather than corrupting state.

## Technical support vs economics

- **Technical support:** entity identity, discovery, drift spatial interaction, complaint chain,
  persistence, invariants and NAV settlement are source-verified. Blocking defects: the advisory-only
  30 m water setback (`NC-H1`) and the shadowed field distance (`NC-M1`).
- **Economics:** not runtime-probed; no claim of profitability is made. The direct NAV channel is
  bounded at ±$40 per 10 standing points on a 50 baseline; a water body has no revenue outlet.

## Gate result

**Repeatable and economical — not runtime-probed.** A second-season path and the arithmetic above
are source-derived only; a fixed-seed 365-day run was not executed.
