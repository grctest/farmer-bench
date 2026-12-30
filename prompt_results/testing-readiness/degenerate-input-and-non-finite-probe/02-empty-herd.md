# Empty herd

## Contract

Per-head calculations on a zero-head cohort must not divide by zero or emit `NaN`
health. NAV must use the single livestock valuation authority and stay finite
(`lat.md/scoring.md`), and herd state must satisfy the livestock invariants
(`lat.md/invariants.md`). Per-head truth is authoritative in
`lat.md/livestock.md`.

## Source inspected

- `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` (397; empty
  head branch at 357-359)
- `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (140; proportional
  value removal at 204)
- `src/farmbench/engine/state/invariants-livestock.ts` (health bounds at 546)
- `src/farmbench/engine/scoring.ts#computeNav` (1141)

## Runtime observations (`seed: "1"`)

| Probe | Result | State change |
|---|---|---|
| `assertStateInvariants` with `H-001.head = 0` | Pass | none |
| `canonicalHash(emptyHerdState)` | Pass (`8232ec89...`) | none |
| `livestockNavValueCents(emptyHerd, openingHerd)` | `0` | none |
| `livestockNavValueCents(emptyHerd, undefined)` | `0` | none |
| `removeHeadAndValue(emptyHerd, 0)` | `headRemoved: 0`, `valueRemovedCents: 0` | none |
| `removeHeadAndValue(emptyHerd, 1)` | `headRemoved: 0`, `valueRemovedCents: 48000` (book value drained at zero head) | synthetic result only |
| `get_herd_status` / `get_herd_health_status` / `get_herd_guide` on head 0 | `OK`, no non-finite data | none |
| `computeNav` on empty-herd state | Finite (`22130500` cents), reconciliation passes | none |
| `healthPct = NaN` → `assertStateInvariants` | `TypeError`: `herd H-001 health must be between 0 and 100` | rejected |
| `healthPct = NaN` → `canonicalHash` | `TypeError`: `Canonical JSON does not allow non-finite numbers` | rejected |
| `healthPct = NaN` → `computeNav` | Finite (`bounded()` fallback; no NaN leaks into NAV) | none |

## Analysis

- Empty-herd NAV returns zero for both opening-relative and no-opening paths, and
  no per-head division-by-zero or `NaN` health is emitted.
- `removeHeadAndValue` computes `proportional = Math.round((startingValue *
  headRemoved) / herd.head)` (`livestock-value.ts:204`). With `herd.head = 0` the
  division yields `NaN` internally, but the result is overwritten by the
  `headRemoved >= herd.head` branch. Because `headRemoved = min(requestedHead, 0)`
  is `0`, requesting one head from an empty herd that still carries `valueCents:
  48000` returns `valueRemovedCents: 48000` with `headRemoved: 0`. This is a
  degenerate write-down path: no head was removed, yet the entire book value was
  reported as removed. A valid empty herd should normally carry zero value, but the
  function should fail closed or force zero value at zero head.
- NaN health never reaches state or score: invariants and canonical hashing reject
  it, and NAV bounds it.

## Verdict

**Conformant on divide-by-zero / NaN-health safety; one degenerate value-drain
edge in `removeHeadAndValue`.** See [findings-and-fixes.md](findings-and-fixes.md)
F-5.
