# Stage 2 — Booking (`manage_herd_work action=schedule`)

Gate verdict: **Partially functional** (source-verified). Booking validates kind/herd/cash/day and posts the fee, but creates only a muster record — no scheduler work order or activation path (HW-01).

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_herd_work action=schedule` M/A/E; `herdId|herd_id`, `kind` (`trim`→`hoof_trim`; closed `hoof_trim|weigh|drench`), optional `day` | order 116.1, `MUTATING_HERD_WORK_ACTIONS` operator gate (`tools/registry/herd-work.ts:78-152`) | `scheduleHerdWorkDay(state,herdId,kind,day,clock)` | session append + fee posting | none (completion is direct call) | `herdWork.sessions[]` (cap 24) | status/alerts when due | debit `labor`/credit `cash` cost by kind (3,000/1,500/2,000c) | `engine/herd-work.ts:258-326 scheduleHerdWorkDay` | source-verified | Executed~, **no scheduler binding (HW-01)** |

## Trace
- Price/due validation: kind closed via `HERD_WORK_KINDS` hasOwn check in both layers (`herd-work.ts:134-136` tool, `engine:265`); herd must exist; cash ≥ fee (`INSUFFICIENT_FUNDS`); `scheduledDay` finite 1–365 floored (`:278-284`). **No past-day check:** booking `day < clock.day` in current year creates an immediately-due session; no year argument exists, so next-year booking is impossible (HW-G Low).
- Session id `HERDWORK-<year>-<herd>-<kind>-<sessions.length>` (`:286`): unique while sessions are append-only & capped; length-based suffix collides only under externally-edited state. No caller-supplied id accepted ✓.
- **HW-01 verified:** `scheduleHerdWorkDay` writes only the session + ledger; grep-trace shows no `createWorkOrder`/scheduler call, no queue entry. Prompt's "scheduler order or only a muster record" → **muster record only**. Completion later goes through `herdWorkCompletionGate` (due ordinal, owner-unavailable+no crew, phase crew hours — `:232-255`), which is a real capacity gate but not scheduler binding/reservation: booking does not reserve crew hours, so many sessions can be booked then fail `CAPACITY_EXCEEDED` at muster time after fees paid (no refund path found).
- Operator gate: mutating actions require `stockOperatorQualified` (owner/empty exempt; hired hand must be available stockperson — `engine/routine-husbandry.ts:144-162`). HW-02: `skill/operatorSkill` ignored; echoed only on `OPERATOR_NOT_QUALIFIED` failure (`tools/registry/herd-work.ts:106-126`), success payloads never include `ignoredArgs`.

## Gate assessment
Exposed ✓ (aliases `action|verb`, `trim|hoof_trim`, id snake/camel all dispatch), Reachable ✓, Executed ~ (record+fee, no order), Effective ~ (due alerts live), Settled ✓ fee once at booking (completion charges only possible chore overtime, stage 3).
