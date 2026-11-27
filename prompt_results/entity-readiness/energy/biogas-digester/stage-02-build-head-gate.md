# Stage 02 — Build and head-count gate — biogas digester

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: build gate and codes | `engine/diversified-enterprises.ts#buildDigester:908` |
| source-verified: codes registered | `tools/tool-codes.ts (SCALE_NOT_MET, PRECONDITION_FAILED, ALREADY_BUILT, INSUFFICIENT_FUNDS)` |
| source-verified: ledger post once | `engine/ledger.ts#postLedgerEntry` |

## Full implementation trace

**Public tool/action.** `build_digester` with no caller-supplied head, price or structure value.

**Availability.** No prerequisite tool; the handler refuses below 100 head with `SCALE_NOT_MET` + `requiredHead`/`currentHead`/`enablingTool:"buy_livestock"`.

**Engine mutation.** Checks `powerAvailable` (`:925`), duplicate `current.digesters.length > 0` (`:937`) and cash (`:941`), then posts equipment debit/cash credit 2,000,000¢ once (`:952`), appends a `DigesterState` and a structure with resale 60% of capital and condition 100.

**Night/scoring.** `powerAvailable` can change at Night via `advancePowerNight`; scoring includes the structure via its resale basis.

**Failure/recovery.** Insufficient herd, no power, duplicate and insufficient cash each return a registered, non-destructive code; no partial posting.

**Invariants.** Digester records are now validated by `assertDiversifiedState` (prior gap closed).

## Conclusion

The build gate charges once, creates a real NAV-bearing structure and posts nothing on failure. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
