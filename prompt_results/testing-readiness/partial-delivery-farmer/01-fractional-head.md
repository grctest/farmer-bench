# Surface 1 - fractional head

Design: `lat.md/scoring.md#Settlement trust boundaries` - `removeHeadAndValue` "rejects
unsafe or negative head counts, caps the write-down at book value, forces zero value at
zero head, re-apportions cohorts and poultry batches via `apportionHead`
(largest-remainder, deterministic), and throws unless
`valueRemoved + remaining == startingValue`".

## Authority

`src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (line 140):

- 145-150: `requestedHead` must be a safe integer and non-negative; herd head must be a
  safe integer and non-negative.
- 159: `headRemoved = Math.min(requestedHead, herd.head)` - a cap, not a refusal.
- 160-201: per-head retirement validates unique `animalIds`, requires exactly
  `headRemoved` ids, and requires every id to be an active tracked individual.
- 203-241: the value write-down and the conservation assertion.
- 242-259: cohorts and poultry batches are re-apportioned to the remaining head.

## Runtime probe (seed 1, opening herd H-001, 60 head, 48,000c)

| request | result |
| --- | --- |
| remove 1.5 | `RangeError: head removal must be a non-negative integer` |
| remove -1 | same `RangeError` |
| remove 0 | no-op, returns the same herd object |
| remove 1 | `headRemoved: 1`, remaining 59 head / 47,200c |
| remove 1,060 | `headRemoved: 60`, remaining 0 head / 0c, no truncation field |

## Verdict

No fractional animal can be invented or destroyed: the guard runs before any mutation.
The over-request truncation is F19-1.
