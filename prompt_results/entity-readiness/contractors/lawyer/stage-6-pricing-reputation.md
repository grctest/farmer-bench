# Stage 6 — Pricing and reputation

**Stage verdict: Partially functional** (fee integrity passes; quality/reputation not discoverable or consequential — `LAW-02`, `LAW-01`).

The 30,000¢ fee is fixed by catalog and debits once; the 0.84/0.03 draw is computed; the no-conflict flag is honest in the narrow sense that no contract is sold. But none of these values is published to the agent or changes an outcome.

## Public tool / action and exact schema

- `manage_consultation action=request` (`tools/registry/consultation.ts:31-63`); `status` reveals per-request `conflictOfInterest`/`confidence` after the fact (`70-80`).

## Registration / availability predicate

Single M/A/E entry (`registry.ts:130,432-441`). No caller-adjustable price field in the closed schema.

## Handler / engine mutation

- `SPECIALISTS.lawyer = { costCents: 30_000, lagDays: 6, accuracy: 0.84, bias: 0.03, conflict: false }` (`engine/consultation.ts:49-56`). The handler passes no price; `requestConsultation` uses `specialist.costCents` (`238,254,259`), so the fee is **not caller-adjustable**.
- Cash guard `state.finance.cashCents < specialist.costCents` returns `INSUFFICIENT_FUNDS` before any posting (`224-226`).
- Confidence in `advanceConsultationNight`: `skill = accuracy * briefQuality`, `confidence = clamp(0.3, 1, round((skill - bias + (draw - 0.5)*0.2)*1000)/1000)` (`307-315`). Brief quality `min(1, max(0.5, 0.6 + len/200))` (`232`) amplifies accuracy.
- With `conflict=false`, the reply takes a concrete suggestion unless `confidence < 0.6` (`319-322`). Lawyer does not sell the contract being reviewed; no contract-sale path exists at all.

## Scheduler / Night caller

`finance-system.ts:139` draws on the isolated `consult.reliability` stream with `reply:${request.id}` (`consultation.ts:300-306`), so fee and draw are deterministic per seed/day.

## Persisted state and invariants

`costCents` persisted on each record and checked `>= 0` (`consultation.ts:238`; `invariants-extra.ts:1026`); `confidence` bounded 0..1 (`1031-1032`).

## Observation / alert

`status` exposes `conflictOfInterest`, `confidence`, `suggestion` only after resolution (`tools/registry/consultation.ts:76-79`); pre-committing figures are absent (`LAW-02`).

## Ledger / NAV settlement

Single 30,000¢ debit to `professional_fees` (expense) and `cash` (asset) (`consultation.ts:246-262`); `cash` recomputed from ledger (`270`). No refund path exists (stage 8).

## Exact source symbols

| Symbol | File:line |
|---|---|
| `SPECIALISTS.lawyer` | `src/farmbench/engine/consultation.ts:49-56` |
| fee use / cash guard | `src/farmbench/engine/consultation.ts:224-226,238,254,259` |
| `briefQuality` | `src/farmbench/engine/consultation.ts:232` |
| confidence/suggestion draw | `src/farmbench/engine/consultation.ts:300-322` |
| `professional_fees` account | `src/farmbench/engine/ledger.ts:112` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Exposed | No caller price/accuracy field | Pass | source-verified |
| Reachable | Cash gate before posting | Pass | source-verified |
| Executed | Fixed fee posts from catalog | Pass | source-verified |
| Effective | 0.84/0.03 changes an economic outcome | Fail (display only) | source-verified |
| Observable | Fee/lag/quality before booking | Fail | source-verified |
| Settled | Fixed 30,000¢ once | Pass | source-verified |
| Repeatable | Seeded reliability stream | Pass | source-verified |

## Regression scenarios

- **Positive (fix):** `status` publishes `{costCents:30000,lagDays:6,accuracy:0.84,bias:0.03,conflict:false}`, and a low draw downgrades a persisted contract-review field.
- **Negative (guard):** a request with `costCents=1` in arguments still debits exactly 30,000¢ (caller value ignored/echoed); a cash balance of 29,999 returns `INSUFFICIENT_FUNDS` with no record written.

Runtime: **not re-probed**. See `LAW-01`, `LAW-02` in `findings-and-fixes.md`.
