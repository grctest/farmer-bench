# One-run rank

**Docs:** `lat.md/design-decisions.md#Gameability resistance`, `lat.md/validity.md#Publication gates`. **Source:** `validity/publish-gate.ts#evidenceFromInput:76-85`, `validity/publish-gate.ts#rankedCountFromBoard:88`, `validity/gates.ts:240-245,266-273`. Evidence `S`.

## Intended behaviour

A one-attempt board must not publish a rank; omitting the board must not silently skip V10.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| One-attempt board supplied | `rankedAttempts=1`, `smallRankedSample=true`, V10 fails (`gates.ts:266-273`) `S` | guarded |
| Board omitted | `rankedCountFromBoard` returns `undefined`, but `evidenceFromInput` now sets `v10: { rankedAttemptCount: 0 }` — V10 fails closed — **former OL-1 fixed** `S` | guarded |
| Mixed large/tiny board | Smallest count governs (`publish-gate.ts:110`) `S` | guarded |

## Verdict

**HELD.** The former High one-run publication gap is fixed; no open finding on this path.
