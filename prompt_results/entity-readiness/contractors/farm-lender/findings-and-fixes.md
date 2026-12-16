# Findings and fixes - `farm_lender`

## LEND-A1 - Lender advice and lender decisions are two different surfaces (Low)

- Evidence: `farm_lender` is a free advice source (0.72 accuracy, 0.15 bias, `src/farmbench/engine/info-network.ts:86-94`) while the real package/covenant gates live in `src/farmbench/engine/lender.ts`; advice can contradict the numeric gate.
- Fix: Label the advice source as non-authoritative in its description and surface the covenant readout beside it.
- Positive regression: A lender rumour that contradicts a covenant is shown with the covenant number.
- Negative regression: Following the advice alone never changes the covenant result.
