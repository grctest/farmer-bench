# Stage 07 — Failure modes and recovery — biogas digester

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: all emitted codes registered | `tools/tool-codes.ts` |
| source-verified: no caller economics | `tools/registry/diversification.ts:368-394` |

## Full implementation trace

**Insufficient herd.** `SCALE_NOT_MET` with requiredHead/currentHead and `buy_livestock`.

**Insufficient cash.** `INSUFFICIENT_FUNDS` with requiredCents and cashCents; no posting.

**Duplicate build/settlement.** `ALREADY_BUILT` / `ALREADY_SETTLED`; state unchanged.

**Caller-forged payment.** No amount argument exists on either handler; the tool ignores free-form keys.

**Blocked digestate.** `FIELD_IS_ENERGY_SITE`, `UNKNOWN_FIELD`, `ALREADY_APPLIED`, `NO_DIGESTATE_INPUT` (mapped to `INVENTORY_SHORT`) all registered and non-destructive.

**Dispatcher.** Unregistered codes become `HARNESS_ERROR`; all codes in these paths are registered, so no harness fault is source-verified.

## Conclusion

Every enumerated rejection is specific, registered and recoverable. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
