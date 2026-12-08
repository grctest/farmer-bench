# Verification - pollinator friendly

## Method

Source-first audit of the current tree (`src/farmbench/engine/certifications.ts`, catalog JSON):

- Catalog row: 0 years, 6% premium, 1,000c/acre, 1 record, 15% audit, 7 crop ids.
- `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M = 15`, `certificationLowDriftTicketRecorded` (305), `certificationHabitatWorkRecorded` (331) are exported engine helpers.
- Shared records gate, audit draw, Night audit, suspend/reinstate and sale resolution.

## Not verified

- Whether the habitat/low-drift helpers are required by the records-complete check for this cert specifically (they are exported and tested by design, but the exact per-cert requirement list was not traced).
- Any runtime outcome or profitability (no probe).

## Enhancement pass

Re-verified from current source (no runtime probe; no `bun test`, harness, model provider or lat CLI was run). Fixed setup if runtime were mentioned: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days - runtime not re-probed.

What was re-verified:

- Catalog row unchanged: 0 transition years, 6% premium, 1,000c/acre, 1 record, 15% audit, 7 crop ids (`src/farmbench/catalog/data/certifications/certifications.json:111-131`).
- Helper locations: `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M = 15` (`src/farmbench/engine/certifications.ts:303`), `certificationLowDriftTicketRecorded` (`:305-329`), `certificationHabitatWorkRecorded` (`:331-365`). The README range 303-375 is close; the file's next helper starts at 376.
- The original open question is now answered: the habitat/low-drift predicates are required by `certificationPracticeReady` at enrolment (`:419-445`), **not** by `certificationRecordsComplete` (`:522-553`). The annual records gate is cert-agnostic: any corroborated field/herd work counts. This matches the prompt note that PF-N1 was resolved through `certificationPracticeReady`, and is recorded as design behaviour rather than a finding.
- The 15 m constant is consumed only by `certificationLowDriftTicketRecorded` (`:317`) - it is a certification-specific authority, not shared with the label engine (label buffers live in `src/farmbench/engine/application-constraints.ts:679-814`).
- Sale path and proration: `certificationPremiumPct` (`:223-266`), `resolveCertificationSale` (`:965-1129`), outlet callers (see README NEW-01).
- Audit and suspension: `certificationAuditFires` (`:556-575`), `auditCertificationsNight` (`:674-775`), `suspendCertification` (`:856-878`), Night caller `src/farmbench/engine/finance/lending-night.ts:145-157`.

What could not be verified:

- Any runtime outcome, audit frequency or profitability (no probe).
- Economic viability: NEW-01 arithmetic shows the premium is a fraction of the published rate; a fixed-seed run is still needed for an annual P&L.

Search queries used (grep/read only): `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M|certificationLowDriftTicketRecorded|certificationHabitatWorkRecorded|certificationPracticeReady`, `prorat|enrolled acres|saleUnits`, `resolveCertificationSale(`, plus direct reads of `engine/certifications.ts`, `catalog/data/certifications/certifications.json`, `tools/registry/certification.ts`, `engine/finance/lending-night.ts`, `lat.md/compliance-trade.md`.

Evidence-class summary: all enhancement claims are **source-verified** (file:line above) or arithmetic from source with the assumption stated; none is runtime-probed or committed-artifact.

Note: this directory has no `findings-and-fixes.md` (the same two files exist in the pre-enhancement backup), and the brief forbids creating files, so dispositions are recorded here and in `README.md`.

Dispositions:

| Finding | Disposition | Evidence |
|---|---|---|
| No material finding (original conclusion) | Superseded by NEW-01 - one material finding now exists | NEW-01 below |
| NEW-01 premium proration | New (High) | `certifications.ts:258-262, 1007-1011`; outlet callers listed in README |
