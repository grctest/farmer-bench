# Stage 7 - Daily and seasonal chores: best and worst

**Entity:** `beef_cow_calf`. **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Cow-calf routines (dehorn, castrate, tag, hoof trim, dental), daily feed/water/mineral, pasture moves and dystocia assistance all exist as paid, skill-gated, once-per-phase actions with persisted records.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `manage_livestock` action table includes the routine ids and `assist_birth`; `feed`, `water`, `minerals`; `move_herd`/`graze_paddock`.
| Reachable | PASS | Routines are dispatchable from the existing action table; skill and cash are checked.
| Executed | PASS | `applyRoutineProcedure` posts cost, rolls a seeded complication and appends a bounded record; `recordDirectHerdChore` charges the chore.
| Effective | PASS | Welfare delta, complication risk, care stamps; a skipped move leaves the paddock un-grazed.
| Observable | PASS | Records on the herd; care status; procedure history prices later sales.
| Settled / durable | PASS | Procedure records and care ledger persist.
| Repeatable | PASS | Once per phase; repeats next phase.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Dehorn | `manage_livestock action=dehorn` | beef allowed | `applyRoutineProcedure` | welfare delta, complication roll, record | n/a | `herd.procedures` | result | 2,200c | `routine-husbandry.ts#ROUTINE_PROCEDURES` | source-verified |
| Castrate | `castrate` | beef allowed | same | same | n/a | procedures | result | 1,800c | same | source-verified |
| Tag | `tag_id` | beef allowed | same | same | n/a | procedures | result | 600c | same | source-verified |
| Hoof/dental | `hoof_trim` / `dental` | beef allowed | same | same | n/a | procedures | result | 1,400/900c | same | source-verified |
| Feed/water/mineral | `feed`/`water`/`minerals` | owned herd | handlers | reserve/quality/minerals | tick consumes | reserves | notices | costs | `registry-livestock.ts`; `registry-livestock-followups.ts#mineralsFollowup` | source-verified |
| Move/graze | `move_herd` / `graze_paddock` | herd in paddock | grazing handler | paddock id, biomass | `advancePaddocksNight` | paddock state | residual | none | `grazing.ts#grazePaddock` | source-verified |
| Assist birth | `manage_livestock action=assist_birth` | calving window | parturition handler | dystocia outcome | n/a | herd health, head | result | vet cost if called | `registry-livestock-husbandry.ts` parturition path | source-verified |

## Findings in this stage

None.

## Positive evidence

- `ROUTINE_PROCEDURES` includes `beef_cow_calf` for dehorn, castrate, tag_id, hoof_trim and dental; the prompt's "resolved" claim is confirmed in source.
- Procedures are skill-gated, cash-gated, seeded for complications and recorded with a bounded history; the same history prices later sales through `procedureSaleMultiplier`.
- A chore cannot be claimed twice in one phase; overtime is charged beyond the phase cap.

## Negative evidence / gaps

- Contractors and hired labour are capacity inputs (skill/availability), not simulated crews; the owner path bypasses the stockperson specialty, as documented.
- Routine procedures do not require an animal-scope selection; they apply to the herd record, so a per-head complication is aggregated.
