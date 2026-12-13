# Stage 7 - Per-specialist cap

Verdict: **works** for enforcement; the published counters are misleading.

## What the stage promises

The agent cannot exceed the cap by spamming one specialist, and the cap blocks
the request.

## What the code does

- `MAX_CONSULTS_PER_SPECIALIST` = 6 (`src/farmbench/engine/consultation.ts:101`);
  `MAX_CONSULTATIONS` = 24 (95).
- `requestConsultation` rejects when the total retained requests reach 24
  (388-390) or when the current-year count for that specialist reaches 6
  (391-399), both with `RECORD_CAP_EXCEEDED`.
- Both tool paths (`manage_consultation action=request`, `consult_union_rep`,
  and the alias) call this one function (registry consultation.ts:166-196,
  356-372), so there is no bypass.
- The identity duplicate window (90 days) and `requestKey` dedupe are additional
  throttles (356-387).

## What works

- The cap is enforced in the state-mutating path, not only displayed.
- A blocked request returns a stable code and writes nothing (no fee is charged
  because the check precedes the ledger entry).

## What is missing

- The status readout's `perSpecialistUsed` counts all retained requests, not the
  current-year count the cap uses (registry consultation.ts:242-250 vs engine
  391-399), and `consultationAlerts` does the same (`perSpecialist`, 1334-1338).
  An agent can be told 6/6 while the current year still has allowance (or vice
  versa after a year rollover). PC-01.
- Retained requests are never pruned: after 24 lifetime requests the market
  closes unless unreplied records are cancelled (which forfeits most fees).
  PC-04.

Runtime: **not re-probed**.
