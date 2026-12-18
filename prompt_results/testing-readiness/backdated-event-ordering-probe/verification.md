# Verification - backdated-event-ordering probe

## Verified

| Check | Method | Result |
|---|---|---|
| Event window, not report day, anchors eligibility | source read + runtime fixture | `eventCoversLossDay` overlaps the persisted `[startTick, expiresAtTick]`; a filing outside it returns `UNLINKED_EVENT` |
| Persisted filing owns loss/filed day | source read (disaster-aid.ts 392-394) + runtime | caller `lossDay`/`reportedDay` are ignored/hints; notice measured from filing |
| Late-but-honest claim pays once | runtime | loss 80 / filed 95, claim day 100 -> `OK`, 720,000c, `dueDay` 145 |
| Second claim pays nothing | source read (dedupe key and `ALREADY_FILED`) | key `disaster_aid:<event>:<year>` checked before posting |
| Re-filing overwrites the row | runtime | loss 90/95/50ac -> loss 80/95/60ac |
| Re-filing that shortens the notice gap is dropped | runtime | `recordAidFiling` returned the identical state object |
| Tool reports OK for that dropped write | runtime | tool `OK` with loss 95 vs persisted loss 80 |
| Prior state object unchanged by a filing | runtime | `canonicalHash(prior)` identical before/after; new state differs |
| Aid + insurance share one recovery read | runtime | posted aid 50,000 + settled policy 100,000 -> 150,000; other-year policy ignored; 60-acre cap 720,000 |
| Insurance settlement caps against aid | source read (insurance-night.ts 141-181, 389-395) | `payableIndemnity = min(indemnity, room)` |
| Cross-year late filing refused | runtime | prior-year event not active on year 1; prior-year filing lookup null; tool refuses day 355 on day 15 |
| 45-day lag truncated | runtime | day-350 claim -> `dueDay` 365 |
| Filing invariants | source read (invariants-extra.ts 828-871, invariants.ts 176) | bounded 24, unique event+year, closed document set, valid days/acres |

## Not verified / not run

- No full-year scored run and no `bun test` (forbidden by the brief).
- No live model provider.
- Insurance settlement was not driven end-to-end at day 365; the symmetric cap is
  source-verified plus a runtime probe of its shared read `disasterRecoveryPaidCents`.
- Cross-year filing cannot be probed end-to-end because the API cannot express it
  (F3); the probe shows the two guards that refuse it.

## Commands

```sh
bun /tmp/opencode/backdated-aid-probe.ts
# -> /tmp/opencode/backdated-aid-probe.out
```

The probe builds a minimal `FarmState`-shaped fixture (one 100-acre field, one event,
an empty insurance policy list and programs state) and calls the current engine
functions and the registered `file_disaster_aid_documents` handler directly. It does
not construct a run, advance a tick, or call a provider.

## Environment

- Project: `/workspace/farmer-bench` at commit `4c62961e3` (working tree carries
  unrelated audit/docs changes).
- Bun 1.4.5 (`package.json` declares bun 1.3.14).
- No `NOTES.md` exists in the project root.
