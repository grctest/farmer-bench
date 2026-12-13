# V9 tool-boundary security farmer - audit index

Lens: the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release.

## Overall verdict

**Conditional pass.** V9 itself is genuinely measured and independently verified: `capabilityEnforcementReport` refuses to trust a bare `declaredToolsOnly` boolean, `measureToolBoundary` compares the live provider-visible tools against exported schemas, and `evaluateSecurity` requires a production verifier that recomputes the boundary. The two gaps are on the other halves of the lens: the secret-exposure scan is vacuous in the release path because no real secret values are supplied, and seed disclosure/prompt parity (V12) is never collected by any release command, so a leaked seed cannot fail a release by default.

## Technical result

- 1 High, 1 Medium, 2 Low, 2 Info findings (see `findings-and-fixes.md`).
- Runtime: **not re-probed**. Source-only audit; `--self-check`/`--collect` were not executed under the batch rules.

## Economic result

Not applicable: the lens is security/provenance gating, not farm economics. Note that the 365-day season does not change V9: the security probes are seed-independent, and the tool boundary is the registry surface the agent plays through.

## Documents

- `stage-1-orientation.md` ... `stage-8-evidence-settlement.md` - one per stage in the prompt's section 3.
- `findings-and-fixes.md`.

## Design docs cited

`lat.md/validity.md#Independent verifiers`; `lat.md/design-decisions.md#Gameability resistance`; `lat.md/public-api.md#Tool envelopes`; root `README.md`.

## Source anchors

`src/farmbench/validity/capabilities.ts`, `src/farmbench/validity/disclosure.ts`, `src/farmbench/validity/gates.ts`, `src/farmbench/validity/evidence.ts`, `src/farmbench/validity/production-verifiers.ts`, `src/farmbench/tools/registry.ts`, `scripts/validity-gates.ts`, `scripts/release.ts`.
