# Stage 7 — Failure modes and recovery (biochar)

Result: **partially functional** (B-1, B-2; latent `MISSING_INVENTORY`). Claims **source-verified**.

## Rejection inventory (handler → dispatcher)

| Condition | Handler code (`soil-amendments.ts#applySoilAmendment`) | Registered? | Dispatcher outcome |
|-----------|------------------------------------------------------|-------------|--------------------|
| Unknown field | `UNKNOWN_FIELD` (line 235) | yes (`tool-codes.ts`) | domain/known rejection, state unchanged |
| Out-of-window stage | `OUT_OF_WINDOW` (line 237) | **no** | `HARNESS_ERROR`, `harness:true` (B-1) |
| Unknown product/id | `UNKNOWN_PRODUCT` (line 245; also tool pre-check line 61) | yes | known rejection, state unchanged |
| Record cap (6) | `RECORD_CAP_EXCEEDED` (line 249) | yes | known rejection; **permanent after 6 lifetime records** (B-2) |
| Missing inventory (only if `requireInventory:true`) | `MISSING_INVENTORY` (line 292) | **no** | latent: no current caller sets the flag, so unreachable; would be a harness error |
| Insufficient cash | `INSUFFICIENT_FUNDS` (line 300) | yes (legacy literal → `INSUFFICIENT_CASH`) | known rejection, state unchanged |
| Duplicate same-stamp call | `ok:true`, `costCents:0` (line 262) | yes (`OK`) | idempotent acknowledgement |

## Other enumerated failures

- **Wrong crop/unit**: `isAmendmentId` rejects unknown ids; inventory consumption
  requires `lot.unit === 'acre'`; rate is `field.acres` so a caller cannot forge a
  rate or quantity. ✔
- **Out-of-window application**: state is unchanged and no ledger posts, but the
  code is unregistered → harness-fault classification, so the agent gets no clean
  domain rejection and the attempt is marked with a harness error. ✖ (B-1)
- **Duplicate application**: same clock stamp is idempotent; a different stamp is a
  legitimate second application (and the third active same-id books the 900¢/acre
  waste penalty). ✔
- **Recovery after expiry**: effects stop correctly, but expired records are never
  pruned; once `records.length >= 6` no further application is possible. ✖ (B-2)
- **Rejection non-destructiveness**: all rejection branches return the original
  `state` before the ledger call; `postLedgerEntry` balances and rejects duplicate
  `onceKey`s. ✔
- **Schema honesty on retries**: supplied-but-unmodelled keys are silently accepted
  under default validation rather than echoed/rejected (B-8). Partial.

## Evidence matrix (E/R/X/F/O/S/P)

| Gate | Status | Note |
|------|--------|------|
| E Exposed | pass | all codes originate from one handler |
| R Reachable | pass | each failure state can be constructed by a correct agent |
| X Executed | pass | rejections short-circuit before mutation/posting |
| F Effective | pass | no state corruption on rejection |
| O Observable | partial | B-1 misclassification, B-8 silent ignores |
| S Settled | pass | at-most-once posting; no money mint |
| P Repeatable | partial | B-2 permanent cap lockout |

## Findings

B-1 (High), B-2 (Medium), B-8 (Low) — see [findings-and-fixes.md](findings-and-fixes.md).
