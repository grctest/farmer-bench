# Stage 7 - Daily management chores: best and worst

**Entity:** `feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Feedlot-relevant routines (pen cleaning, tag, castrate, dehorn, hoof, dental), daily feed/water, pen remediation and vet response exist as paid, once-per-phase, persisted actions.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `manage_livestock` action table: `pen_cleaning`, `tag_id`, `castrate`, `dehorn`, `hoof_trim`, `dental`, `remediate_pen`, `clean_incident`, `feed`, `water`, `call_vet`. |
| Reachable | PASS | Dispatchable from the existing action table; skill/cash gates. |
| Executed | PASS | `applyRoutineProcedure` posts cost, rolls complications, appends bounded records; `remediatePenLivestock` books a 3,500c round.
| Effective | PASS | Welfare deltas, pen condition recovery, care stamps.
| Observable | PASS | Procedure records, care status, pen band.
| Settled / durable | PASS | Records and pen history persist.
| Repeatable | PASS | Once per phase; next phase repeats.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Pen cleaning | `pen_cleaning` | feedlot only | `applyRoutineProcedure` | welfare delta, record | n/a | procedures | result | 1,200c | `routine-husbandry.ts#ROUTINE_PROCEDURES` | source-verified |
| Tag/castrate/dehorn | respective actions | feedlot allowed | same | same | n/a | procedures | result | 600/1,800/2,200c | same | source-verified |
| Hoof/dental | `hoof_trim`/`dental` | feedlot allowed | same | same | n/a | procedures | result | 1,400/900c | same | source-verified |
| Remediate | `remediate_pen` | once per phase | `remediatePenLivestock` | pen round, history | pen condition | pen state | result | 3,500c | `registry-livestock.ts#remediatePenLivestock` | source-verified |
| Feed/water | `feed`/`water` | owned herd | handlers | reserve | tick consumes | reserves | notices | costs | `registry-livestock.ts` | source-verified |

## Findings in this stage

None.

## Positive evidence

- `ROUTINE_PROCEDURES` includes a feedlot-only `pen_cleaning` and admits feedlot for tag/castrate/dehorn/hoof/dental.
- Procedures are skill-gated, cash-gated and complication-seeded; a duplicate claim in the same phase is refused.
- Pen remediation is a real paid repair with bounded history, not an erasure.

## Negative evidence / gaps

- Chores are direct-charge actions with an overtime counter; full work-order binding with hired crews is a separate path, and contractors are capacity inputs only.
