# Stage 8 — Cancellation, penalties and failure modes

**Stage verdict:** Partially functional.
**Evidence class:** source-verified.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `cancel_residue_test`, `dispose_residue_failed_lot`, `clear_honey_residue`, `run_residue_test`. |
| Reachable | Pass | All four are unconditional and phase `M/A/E`. |
| Executed | Pass | Each validates arguments and refuses unknown lots / wrong state. |
| Effective | Partial | Re-sampling (one paid retest), disposal (book-value write-off) and clearance exist; cancellation is a no-op (LAB-L1); honey clearance is bypassable (LAB-H3). |
| Observable / recoverable | Partial | `dispose_residue_failed_lot` returns `writtenOffCents`; `clear_honey_residue` returns `cleared:true` and echoes `verified`; held lots surface unregistered code (LAB-C1). |
| Settled / durable | Pass | Disposal writes `losses` debit / `inventory` credit, removes the lot, and refuses pledged lots (`SALE_REQUIRES_LIEN_RELEASE`). |
| Repeatable / economical | Partial | Disposal is a loss at book value with no invented fee; nothing prevents repeated clearance attempts after failure. |

## Rejection-code audit

| Scenario | Code | Specific? | Registered? |
|---|---|---|---|
| Active withdrawal on lab screen | `WITHDRAWAL_ACTIVE` | yes (with cause, days) | yes |
| Quarantined source herd | `QUARANTINE_BLOCK` | yes | yes |
| Product not residue-tested | `VALIDATION_ERROR` | yes (reason) | yes |
| Unknown lot | `UNKNOWN_LOT` | yes | yes |
| Already screened (cancel) | `ALREADY_TESTED` | yes | yes |
| Positive residue screen | `RESIDUE_REJECTED` (sale) | yes | yes |
| Failed residue lot at donation/generic outlet | `RESIDUE_HOLD_ACTIVE` | yes | **no → HARNESS_ERROR (LAB-C1)** |
| Honey colony residue | `HONEY_RESIDUE_VIOLATION` | yes | yes |
| Honey withdrawal | `HONEY_WITHDRAWAL_ACTIVE` | yes | yes |
| Disposal of pledged lot | `SALE_REQUIRES_LIEN_RELEASE` | yes | yes |
| Insufficient cash for fine | (no code) | **no** | — **(LAB-H2)** |

## Cancellation

Tests are synchronous; there is no pending state. `cancel_residue_test` can only return
`UNKNOWN_LOT` or `ALREADY_TESTED` and never mutates state
(`food-safety-residue-lab.ts:406-448`). This is non-destructive but functionally inert
(LAB-L1).

## Honey residue disposal

- The colony flag is cleared only when `clearApiaryResidueViolation` finds
  `colony.honeyKg <= 0`, a `residue_test` pass in the colony `chainAudit`, or any
  passing `honey_extracted` lot on the farm (`food-safety.ts:1096-1109`).
- `harvestApiaryHoney` never checks `chemicalResidueViolation` and harvest can bring
  `honeyKg` to 0, so `clear_honey_residue` can clear the flag without disposal of the
  tainted honey lot (**LAB-H3**).

## Findings

- **LAB-H3**, **LAB-H2**, **LAB-C1**, **LAB-L1**.
