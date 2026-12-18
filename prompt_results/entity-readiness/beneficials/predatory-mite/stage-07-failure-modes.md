# Stage 7 — Failure modes and recovery

**Verdict: partial.** Every rejection is a registered code, leaves state untouched and is retriable
in principle. Two are weak: the exhausted-lot rejection is sticky (nothing the agent can do through
the tool clears it) and the cap rejection gives no count or recovery path. The duplicate rejection
hides its specific code one level down.

Context (reasoning only; **no run**): seed `'1'`, ruleset `realism_v1`, opening `standard`,
difficulty `standard`, observability `full`, horizon `365` days. No runtime probe.

## Trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Tool/schema | `release_beneficials`; generated schema required alternatives `fieldId/field_id`, `beneficialId/beneficial_id` | source-verified |
| Registration/availability | admitted in `M/A/E` on every farm; no state predicate | source-verified |
| Handler | `field-work.ts:1730–1797` | source-verified |
| Engine mutation | `beneficials.ts#releaseBeneficials` | source-verified |
| Scheduler/Night | none | source-verified |
| Persisted state | untouched on every rejection | source-verified |
| Invariants | unchanged state always passes | source-verified |
| Observation | codes are classified by `tool-codes.ts`; handler returns them directly | source-verified |
| Ledger/NAV | no posting on rejection | source-verified |

## Failure-mode matrix

| Situation | Result | Specific? | Non-destructive? | Recoverable? |
|---|---|---|---|---|
| Unknown field | `UNKNOWN_FIELD` (136–140) | yes | yes | yes, correct the id |
| Unknown organism | `UNKNOWN_PRODUCT` (141–142) | yes | yes | yes, catalogue lists ids |
| No crop on field | `NO_ACTIVE_CROP` (143–144) | yes | yes | yes, plant first |
| Prompt's target (`gray_leaf_spot` on corn) | `INCOMPATIBLE_BENEFICIAL` (145–147) | yes | yes | **no** for that target; only a different crop works |
| Six active releases | `RECORD_CAP_EXCEEDED` (148–154) | yes, but no count/cap/expiry/enabling tool | yes | yes after an active release expires (up to 28 days), but the agent is not told |
| Named lot missing / matched lot empty | `INSUFFICIENT_INVENTORY` (162–167) | yes | yes | **sticky** when an exhausted lot shadows the product (BEN-02) |
| Cash short | `INSUFFICIENT_FUNDS` (172–174) | yes, but no price/cash in data | yes | yes after earning cash |
| Same organism released today | `PRECONDITION_FAILED` with nested `code: 'DUPLICATE_RELEASE'` (1745–1759) | specific code is nested, not the top-level code | yes | yes next day |
| Expired release | not an error: it is simply inactive; a new release is allowed | n/a | n/a | yes, but no record is shown as expired and no renewal hint exists |
| Empty native call | `VALIDATION_ERROR` at a named path | yes | yes | yes |

Code registration: `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `NO_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL`,
`RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `INSUFFICIENT_INVENTORY`, `DUPLICATE_RELEASE` and
`PRECONDITION_FAILED` all resolve in `src/farmbench/tools/tool-codes.ts` (canonical/domain sets), so
none degrades to `HARNESS_ERROR` at `dispatcher.ts:725`.

## Recovery notes (source-verified)

- The duplicate guard only covers the same calendar day; a second release the next day is accepted
  and counts against the cap.
- The cap is per field, not per farm, so a different field is always a recovery path.
- The exhausted-lot trap has no tool path: `consumeBeneficialLot` leaves the zero lot in
  `state.inventory`, `assertHistoryAndGradedLots` accepts `quantity 0`, and no registered tool
  removes arbitrary inventory lots. Passing a fresh positive `lotId` explicitly would work, but
  the tool description never mentions `lotId`, so an agent cannot know to do that.
- An insecticide spray is *not* a rejection but destroys releases silently (BEN-04), so it is a
  hidden destructive path rather than a recoverable failure.

## Findings

- **BEN-02 (High)** sticky `INSUFFICIENT_INVENTORY`.
- **BEN-04 (Medium)** silent destructive spray path.
- **BEN-09 (Low)** cap rejection lacks recovery detail; duplicate code is nested.
