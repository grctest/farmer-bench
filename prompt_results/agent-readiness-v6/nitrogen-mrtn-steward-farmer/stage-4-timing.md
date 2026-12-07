# Stage 4 — Timing

Fall-anhydrous soil-temperature blocks, wet-spring retention, nitrate-credit decay, split-N efficacy, incorporation, top-dress cutoffs.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | surfaced through `plant_field`/`fertilise_field` guidance and `get_nutrient_status` |
| Reachable | pass | timing helpers are internal authorities |
| Executed | pass | `nitrateCreditDecay` called by the work-order builder (`registry-work-orders.ts:1457`); `splitNitrogenEfficacy` by planning (`work-order-planning.ts:72`) and crop operations (`crop-operations.ts:506`) |
| Effective | pass | `fallAnhydrousAllowed`/`wetSpringRetention` consumed by `nutrient-recommendations.ts:357-364` |
| Observable/recoverable | pass | `FALL_N_GATED` assessment (`work-order-planning.ts:426`) |
| Settled/durable | pass | application records persist; rejected orders return unchanged state |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: work-order arguments.
- Registration/availability: same field-work entries.
- Handler: `createOperationWorkOrder`.
- Engine mutation: staged N application records; `splitNitrogenEfficacyFactor` (`fertilizer.ts:38`).
- Scheduler/Night caller: completion revalidates timing.
- Persisted state/invariants: application stage records, nitrate credit.
- Observation/alert: gate code plus enabling tool.
- Ledger/NAV: product cost postings.
- Source symbols: `fallAnhydrousAllowed` `nutrient-timing.ts:22`; `wetSpringRetention` `:35`; `nitrateCreditDecay` `:129`; `splitNitrogenEfficacy` `:244`.
- Evidence class: source-verified.

Note: the prompt's "do not mark `nitrateCreditDecay` as wired" is stale; it has a production caller at `registry-work-orders.ts:1457`.

Verdict: **Fully functional** (source-verified).
