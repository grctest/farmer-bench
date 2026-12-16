# Stage 5: Dedupe

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `claim_prevented_planting` schedules a PP item; day-365 settles crop loss | `insurance-engine.ts:649`; `insurance-night.ts:140` |
| Reachable | Policy/event/year with a persisted acre marker | `insurance-engine.ts:701-710` |
| Executed | PP paid key `pp_paid:<dedupeKey>` written; in-pass set | `insurance-engine.ts:662-694`, `:739-741` |
| Effective | Replayed or re-filed duplicate PP drops with `PREVENTED_PLANTING_DUPLICATE` | `insurance-engine.ts:671-694` |
| Observable | Duplicate notice | same |
| Settled | PP posts cash/other income once | `:742-769` |
| Repeatable | **PP and crop loss do not share a claim identity** | see F-01 |

## Trace and notes

- PP dedupe is keyed from the scheduled item id (`preventedPlantingDedupeKey(item.id)`, `insurance-engine.ts:533-550`) plus the persisted acres marker (`preventedPlantingAcresKey`, `:581-586`), with a crop-year cumulative key shared across events (`:592`).
- The crop-loss settlement is keyed by the policy's `settledYear` stamp. There is no shared key between a PP payment on a policy and a crop-loss indemnity on the same policy/year, so the two paths can both pay and PP acres stay in the indemnity base (F-01).
- **F-04 (Low):** PP items without a `PP-` id shape yield `dedupeKey === null` and fall back to the scheduled quantity with no paid marker (`insurance-engine.ts:702-705`), so a malformed item can pay without dedupe.

Findings: F-01, F-04.
