# Stage 3 - Ration discipline

`evaluateRation` and `rationSwitchPenalty` should enforce component completeness and switch loss across the documented transition days.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `evaluateRation` (`src/farmbench/engine/livestock-ration.ts:210`), `rationSwitchPenalty` (`:460`). |
| Reachable | pass | `feedlot` has a published ration profile (`livestock-ration.ts:74`), so `evaluateRation` does not take the free-complete branch. |
| Executed | pass | Ration completeness is evaluated on the feed path (`registry-livestock.ts:626`, `livestock-nutrition.ts:1056`, `livestock-husbandry.ts:291`, `livestock-processing.ts:316`). |
| Effective | pass | Incomplete ration returns `outputMultiplier` 1 / 0.7 / 0.45 (or 0.5 forbidden), which reduces intake/quality downstream (`livestock-ration.ts:297-308`). |
| Observable | pass | `missing`, `complete`, `substituteOnly`, `forbidden`, `code` returned. |
| Settled | pass | Switch penalty is read from persisted seam dates and clock ordinal (`livestock-husbandry.ts:373`; `livestock-ration.ts:463-471`). |
| Repeatable | pass | Penalty expires after `RATION_TRANSITION_DAYS`. |

## Full trace

- Public tool / action: feed ration assignment / processing.
- Handler: husbandry feed action (`livestock-husbandry.ts:291`).
- Engine mutation: ration result drives output multiplier and health penalty.
- Scheduler / Night caller: switch penalty checked during the herd work cycle (`livestock-husbandry.ts:373`).
- Persisted state / invariants: last ration-change ordinal, fed component list.
- Observation / alert: ration completeness in status.
- Ledger / NAV: feed cost and reduced output.
- Source symbol: `livestock-ration.ts#evaluateRation`, `#rationSwitchPenalty`.
- Evidence class: source-verified.

## Notes

- Feedlot is a non-dairy species, so the dairy-only TMR branch (`livestock-ration.ts:255-296`) does not apply; it uses the generic required/substitutes branch (`:297-308`).
