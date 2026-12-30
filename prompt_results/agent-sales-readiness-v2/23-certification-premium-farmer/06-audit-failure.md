# 06 — Audit failure

**Question:** fail an audit under `--seed 1`; is the certificate revoked and the premium removed on the next sale?

## Audit authorities

- Draw: `certificationAuditFires` (`src/farmbench/engine/certifications.ts:654`) draws
  `uniform(seed, 'events', yearIndex, phaseCoordinate(yearIndex,'night','certification',appId), 0)`
  and fires when the draw is below `audit_probability_pct/100`. The day is deliberately **not**
  in the coordinate, so the draw is one annual chance per application-year.
- Persistence: `certificationAuditDecision` (`:697`) writes a fired/skipped outcome marker once
  per application-year (`certification_audited:<app>:<year>:fired|skipped`), so retrying a sale
  cannot re-roll a missed draw.
- Suspension: `suspendCertification` (`:1033`) sets `status: 'suspended'`,
  `lastAuditPassed: false` and a 365-day `suspendedUntil` window.
- Fine: `settleCertificationFraudFines` (`:764`) posts
  `INSPECTION_FINE_CENTS.certification_fraud = 50000` (`compliance.ts:887`) to `fines`/`cash`
  (any unpaid remainder to `accounts_payable`) and marks the violation inspected.
- Triggers: the nightly sweep `auditCertificationsNight` (`:839`) is called from
  `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:181`) whenever any
  certification application exists. `resolveCertificationSale` runs the same decision at a
  sale attempt for incomplete records.

## Seed-1 failure (runtime-probed)

Seed-1 draw for application id `CERT-0-90-1`:

- `organic_transitional` (35%) fires (`draw < 0.35`); `local_csa` (10%) also fires for this id.
- `CERT-0-91-1` (`organic_transitional`) does **not** fire — that arm is the "missed draw"
  counter-example.

Arm `CERT_NO_RECORDS` (enrol day 90, no records filed):

- after `plant_field` ticks: `status: certified`;
- after harvest ticks / Night sweep: `status: suspended`, violation
  `{ kind: 'certification_fraud', fineCents: 50000, inspected: true }`;
- first sale after suspension: `sell_spot` `OK`, **no `certificationPremiumPct`**, effective
  price 385c (same as BASE), gross 616,385c. The premium is removed;
- `get_certifications`: `status: suspended`, `lastAuditYearIndex: 0`,
  `lastAuditPassed: false`, `recordsComplete: false`.

Arm `CERT_FIELD_RECORD` (attempted field record refused, see F1) reproduces the same
suspension and fine.

Arm `CERT_SKIPPED_DRAW` (application id `CERT-0-91-1`, incomplete records):

- stays `status: certified` (draw missed, no suspension, no fine);
- every sale returns `premiumWithheldReason: "No 9% certification premium paid: records incomplete for [CERT-0-91-1]"` and pays base 385c.

Arm `LOCAL_CSA_FAIL` (local_csa, incomplete records, night draw fires):

- `get_market_channels` initially `gateSatisfied: true`; after the Night audit
  `status: suspended`, fine 50,000c; `sell_direct food_hub` → `CERTIFICATION_REQUIRED`
  (see `07-channel-access.md`).

## Gaps found

- **F1 (HIGH)**: a field-only certification cannot be audited cleanly because field evidence is
  refused — see `findings-and-fixes.md`.
- **F3 (MEDIUM)**: a clean audit is never *recorded*. Both audit paths `continue` when
  `certificationRecordsComplete` is true, so `lastAuditPassed` stays undefined for every
  compliant claim; the only writer of `lastAuditPassed: true` is `reinstateCertification`.
  In the current model "passing an audit" is not a reachable state.
- **F4 (MEDIUM)**: `get_certifications` reports `expectedRecords: 0` while suspended
  (`certificationExpectedRecords` returns 0 unless `certified`), concealing the 2 records the
  claim still owes.
- **F6 (LOW)**: the suspension and fine are not surfaced as a `notices` row. In every suspended
  arm `get_observation.alerts` filtered on `/certif|audit|suspens/i` was `[]`. The agent can
  only learn from `get_certifications` or the compliance requirement row.

## Reinstatement (source-verified, not probed)

`reinstate_certification` (`src/farmbench/tools/registry/compliance.ts:1053`) lifts a suspension
for `certificationReinstatementFeeCents` (`fee_cents_per_acre * acres`) and restores
`lastAuditPassed: true`. It is listed as the `enablingTool` on the compliance requirement row and
on the observation alert `certification:<id>:reinstatement` (`observe-alerts.ts:978–983`).

## Evidence class

- `runtime-probed` (seed 1): `CERT_NO_RECORDS`, `CERT_FIELD_RECORD`, `CERT_SKIPPED_DRAW`,
  `LOCAL_CSA_FAIL`.
- `source-verified`: `certifications.ts#certificationAuditFires`,
  `#certificationAuditDecision`, `#suspendCertification`, `#settleCertificationFraudFines`,
  `#auditCertificationsNight`; `lending-night.ts:181`.
