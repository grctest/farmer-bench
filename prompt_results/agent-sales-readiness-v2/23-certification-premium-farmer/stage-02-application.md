# Stage 2: Application

**Auditor question.** Call createCertificationApplication; is it exposed and does it mutate real state?

## Design claim

An application should debit the fee and persist a transition/certified application.

## Source-verified evidence

`engine/certifications.ts#createCertificationApplication` (`:697-742`) computes `feeCents = fee_cents_per_acre * acres`, sets status `certified` when `transition_years===0`, otherwise `applying` with a computed `certifiedAt`, and throws on invalid acres. Its live caller is `tools/registry/certification.ts:116` (`apply_certification`), which also posts the fee through the ledger; the tool is in the dispatcher registry and has a schema fallback (`['acres','action',...]`).

## Runtime / artifact evidence

Source-verified caller chain; committed mechanic scenario `certification_welfare_sale` records an `apply_certification` tool code `OK` in `docs/reference/scripted-year-baseline.json` (artifact-backed, not re-run here).

## Verdict

**WORKS — exposed and state-mutating.**

## Fix

None.

