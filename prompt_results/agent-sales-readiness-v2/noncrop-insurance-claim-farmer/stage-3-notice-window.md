# Stage 3 — Notice window

Does `claimNoticeMet` enforce 30 days, with a caller attestation unable to waive the deadline?

**Result: partial — the caller attests the loss date.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| 30-day notice window | `CLAIM_NOTICE_DAYS` | src/farmbench/engine/non-crop-insurance.ts:100 | source-verified |
| Helper rejects report-before-loss and settled claims; enforces `reported - loss <= 30` | `claimNoticeMet` | src/farmbench/engine/non-crop-insurance.ts:103-117 | source-verified |
| Claim tool reads `lossDay` from the caller | `claim_non_crop_loss` | src/farmbench/tools/registry/insurance.ts:1166 | source-verified |
| Reported day is forced to the current clock day | handler | src/farmbench/tools/registry/insurance.ts:1221 | source-verified |
| Notice check uses the caller loss day | `claimNoticeMet(lossDay, reportedDay, ...)` | src/farmbench/tools/registry/insurance.ts:1264 | source-verified |
| Loss evidence carries its own dates (incident opened day, event window) | `deriveNonCropLossCents` | src/farmbench/engine/non-crop-insurance.ts:598-666 | source-verified |

## Trace notes

The reported day is correctly pinned to today, but the loss day is caller-supplied and only bounded to `1..today`. An agent with a real loss 40 days ago can pass `lossDay = today`, and `claimNoticeMet` returns true. The incident/event records already carry authoritative dates that could be used instead. See F68-3.
