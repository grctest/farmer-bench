# 36 — Roll cancel force majeure farmer

Lens: priced rolls, spot buybacks and evidence-gated relief must pay published fees.

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: **Partially functional -> Partially functional**, unchanged).

**Enhancement pass:** 3 findings confirmed (F36-2, F36-4, F36-5), 1 corrected (F36-3, Medium -> Low: the fee is in the tool result, only the ledger line is missing), 1 invalidated (F36-1: `file_force_majeure` and the safety-inspection tools are registered and do write the evidence), 1 new (NEW-01: rolling an HTA bypasses the one-shot `price_hta` lock). No runtime probe was run.

- **Technical result:** all three tools (`roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`) are registered and mutate state. Roll charges the published per-bushel fee and re-prices the contract. Cancel buys back at the engine spot plus the shortfall adder and nets the cancellation fee. The force-majeure tool correctly refuses a claim without evidence, and the evidence itself is producible via `file_force_majeure` / `complete_safety_inspection`.
- **Economic result:** roll and cancel post real cash movements. Force-majeure relief is reachable in normal play (corrected), but the cancel net formula can be arbitraged by signing and immediately cancelling a high-priced forward, and rolling an HTA re-locks it cheaply.

No runtime probe was run (audit brief). See [[verification]].

## Evidence setup

Seed 42 (audit brief), current ruleset, "standard diversified farm", 365 days. Nothing executed.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation, 2 Outcome helpers, 3 Fee bands | [stage-1-2-3-orientation-helpers-fees.md](stage-1-2-3-orientation-helpers-fees.md) |
| 4 Roll, 5 Cancel | [stage-4-5-roll-and-cancel.md](stage-4-5-roll-and-cancel.md) |
| 6 Force majeure, 7 Probe | [stage-6-7-force-majeure-and-probe.md](stage-6-7-force-majeure-and-probe.md) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
Verification: [verification.md](verification.md)
