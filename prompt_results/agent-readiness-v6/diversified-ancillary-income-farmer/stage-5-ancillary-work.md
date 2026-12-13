# Stage 5 - Ancillary and custom work

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `post_custom_offer`, `record_ancillary_income`
(`src/farmbench/tools/registry/finance.ts:2580-3060`).
Engine: `src/farmbench/engine/ancillary-income.ts`.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | both entries registered once in `finance.ts` | `finance.ts:2580,2633` | source-verified |
| Reachable | Pass | offer posting requires an id, positive safe-integer rate and units; duplicates return `ALREADY_SETTLED`; licence flag can be granted in the same call | `finance.ts:2586-2626` | source-verified |
| Effective | Pass | settlement reads the rate and units only from a posted offer; caller `rateCents`/`units` are ignored (`NO_OFFER` if no match) | `finance.ts:2651-2755` | source-verified |
| Effective | Pass | custom work requires a completed harvest work order bound to a machine (`NO_WORK_EVIDENCE` names `harvest_field`); wage-only off-farm work needs no offer | `finance.ts:2758-2766` | source-verified |
| Effective | Pass | phase caps (morning 6000, afternoon 9000, evening 4500, night mapped to evening) and a 4,000,000-cent season cap truncate income; dominance guard raises a notice and blocks further capped work | `ancillary-income.ts:21-33,187-197`; `finance.ts:2843-2940` | source-verified |
| Effective | Pass | settled custom work is refused on replay by a completion key plus a day marker; late settlement is once-keyed | `finance.ts:2810-2840` | source-verified |
| Effective | Pass | late or failed work requires a real neighbour (`UNKNOWN_NEIGHBOUR`), pays a liability and hits standing | `finance.ts:2789-2809`; `ancillary-income.ts:152-179` | source-verified |
| Effective | **Fail** | `fuelCents`, `laborCents`, `wearCents` and `travelCents` are caller-supplied. They are posted as expense debits and subtracted from cash, so a caller that omits them receives the full capped gross as cash with zero cost posted (DI-01) | `finance.ts:2755-2960`; `ancillary-income.ts:117-143` | source-verified |
| Owner availability | Partial | `OWNER_ANCILLARY_HOURS_AVAILABLE = 12` is a local constant, not `OWNER_OPERATOR_BANDS.maxHoursPerDay`, and `wellbeing.workedHoursToday` is not read, so ancillary work can stack on an already-full owner day (DI-02) | `finance.ts:167,2774-2786` | source-verified |
| Observable | Pass | response reports gross, recorded, cost, net, caps, remaining phase/season, dominance flags, ignored args | `finance.ts:2942-3000` | source-verified |
| Recoverable | Pass | invalid calls report their own error before settlement history; refusals leave state unchanged | `finance.ts:2770-2800` | source-verified |

## Notes

- The offer-matching and cap machinery is solid. The cost side is the hole: the
  engine trusts the agent's own cost numbers, exactly the caller-controlled
  economics the audit is meant to find.
- Nothing was executed.
