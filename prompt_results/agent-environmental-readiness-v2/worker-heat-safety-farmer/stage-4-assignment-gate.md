# Stage 4 — Assignment gate

Purpose: check the safety gate is enforced at activation, not advisory. **Verdict: working**

## Design intent

`lat.md/compliance-trade.md#Employment compliance and PPE`. [committed-artifact]

## Source verification

- `safety.ts:71-100` gate returns OK/LABEL_VIOLATION/REGULATORY_BLOCK with reasons.
- `task-assignments.ts:302-332` `cdlGateForHaul` calls the gate; `registry-work-order-activation.ts:388` calls it for work-order activation.
- `labor-training.ts:78-99` `attemptCertification` is the reachable remedy.

## Runtime probe

- Uncertified spray -> LABEL_VIOLATION; uncertified equipment_operation -> REGULATORY_BLOCK; certified spray -> OK. [runtime-probed]

## What works

Uncertified assignments are refused and the certificate can be earned through a paid seeded exam.

## What is broken or missing for an AI agent

Status does not name the certification tool when that is the gap (L4).

## How to fix

Add per-gap enabling tools (L4).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: evaluateWorkSafety (:71) refuses uncertified assignments and recordSafetyIncident (:164) books cash.
