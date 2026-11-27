# Stage 4: Timing

Verify fall-anhydrous blocks, wet-spring retention, nitrate-credit decay, split-N efficacy and top-dress cutoffs reach persisted records and are revalidated on activation.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`nutrient-timing.ts` helpers and `crop-operations.ts:248` split-N factor; no separate public timing tool.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | n/a engine-only | source-verified | Pass |
| Executed | nutrient-recommendations.ts:349/356 | source-verified | Pass — fall/wet live |
| Executed | crop-operations.ts#splitNitrogenEfficacy:248 | source-verified | Pass |
| Executed | nutrient-timing.ts#nitrateCreditDecay:126 | source-verified | Fail — no caller (V29-01) |
| Effective | fallAdjusted rate :639-646 | source-verified | Pass |
| Observable | get_nitrogen_guidance | source-verified | Pass |
| Repeatable | pure timing helpers | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** Reached through `fertilise_field` and the agronomy tick; no standalone timing tool.
- **Registration and availability predicate:** Order prerequisites: owned field, product inventory, machine/operator activation.
- **Handler / dispatcher validation & normalization:** No separate handler; timing factors are embedded in the recommendation and application records.
- **Engine mutation:** `fallAnhydrousAllowed`/`wetSpringRetention` gate the rate (nutrient-recommendations.ts:349/356); `nitrateCreditDecay` is never called.
- **Scheduler / Night caller:** Agronomy completion consumes persisted application records.
- **Persisted state and invariants:** Application timestamps and factors persisted; invariants validated.
- **Observation / alert / recovery:** `get_nitrogen_guidance` reports fall plan and retention.
- **Ledger / NAV settlement:** Retention factor inflates recommended rate and therefore cost.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V29-01 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
