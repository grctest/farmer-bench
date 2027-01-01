# The certification-premium farmer — sales-readiness audit

Audit of `prompts/sales-prompts/23-certification-premium-farmer.md` against the current tree.
Re-derived 2026-12-29 with source verification and a fixed-seed (`--seed 1`) dispatcher probe.

## Verdict

**Implemented — the certification-premium loop is now reachable, observable and enforced end-to-end.**
Every HIGH/MEDIUM/LOW finding from the original audit is fixed and verified by regression tests and a
fresh seed-1 dispatcher probe.

- **Implemented since the audit.**
  - **F1** — field work corroborates a dated record (`certificationEvidenceCorroborated` derives the
    completion day from `lastProgressTick` when `dueDay` is null), so a crop-only farm can complete
    records and earn the premium. Probe `CERT_FIELD_RECORD`: `log_certification_record` → `OK`.
  - **F2** — `buildObservation` keeps `sales.credentials` (status, transition remaining, premium,
    record completeness) inside the sales budget, and `catalogues.channels` now publishes
    `requiresCertification` (`food_hub: "local_csa"`, spot channels `null`).
  - **F3** — a compliant claim now passes its seeded audit and records `lastAuditPassed: true`;
    `get_certifications` publishes `auditOutcome: "passed" | "skipped" | "failed" | null`.
  - **F4** — `certificationExpectedRecords` reports the records an applying/suspended claim still
    owes (e.g. 2 for a suspended `organic_transitional`).
  - **F5** — all crop sale paths route through `certificationDefinitionsFor` /
    `certificationsWithTransitional` (verified; regression test added).
  - **F6** — a failed audit appends a `CERTIFICATION_SUSPENDED` notice and publishes a
    `certification:<id>:suspended` observation alert naming `reinstate_certification`.
  - **F7** — the stale proration-basis assertion is updated; `admin-fixes-certification` passes 9/9.
- **Verified still working.**
  - `apply_certification` posts the fee and appends the application; `sell_spot` pays the 9%
    premium (effective 400c vs 363c in the post-fix probe), and a failed audit suspends the claim,
    posts a 50,000c fine, removes the premium and closes the `local_csa` food-hub gate.
  - Caller-supplied prices remain refused (now by the schema-typed `priceCentsPerUnit` check:
    `VALIDATION_ERROR` with `ignoredArgs: ["priceCentsPerUnit"]`).
- **Resolved without code change.**
  - **F8 (INFO)** — certification still has no buyer/neighbour standing contract in the shipped
    design docs; this is a documented design boundary, not a defect.
- See the **Implementation status** section of
  [findings-and-fixes.md](findings-and-fixes.md) and the fresh transcript in
  [verification.md](verification.md).

### Original audit verdict (pre-fix evidence, retained)

**Partial — the premium→price→cash leg is real once records are complete, but the record gate is unreachable for a crop-only farm and `buildObservation` hides certification status and premium channels.**

- **Works.**
  - `apply_certification` is exposed and mutates real state: it posts the fee (`marketing` debit / `cash` credit) and appends the application. Seed 1: `CERT-0-90-1`, 60,000c for 40 acres of `organic_transitional`.
  - `ORGANIC_TRANSITIONAL_DEFINITION` (0y transition, 9% premium, 35% audit, 2 records) is reachable and honoured by the sale path; a 3-year `organic` claim returns `CONFIRM_REQUIRED` and stays `applying` (1,095 days), paying 0.
  - `certificationPremiumPct` has one live caller, `resolveCertificationSale`, and the premium is multiplied into the settled price and cash by `sell_spot`, `sell_direct`, `settle_elevator`, specialty settlement and livestock sales.
  - Seed-1 `sell_spot` with complete records: `certificationPremiumPct: 9`, effective price 421c (429c quote × grade × 1.09) vs BASE 385c (432c quote × grade), gross 679,494c vs 616,385c, cash +677,795c vs +614,844c.
  - Caller-supplied prices are refused: `sell_spot { priceCentsPerUnit: 999999 }` → `INVALID_SALE / CALLER_PRICING_IGNORED`.
  - A failed seeded audit removes the certificate and the premium: `CERT-0-90-1` suspends at Night, a 50,000c `certification_fraud` fine is posted, the next sale pays base only, and the `local_csa` food-hub gate flips to `CERTIFICATION_REQUIRED`.
- **Broken / missing.**
  1. **HIGH — field-scoped certification records are unreachable.** `certificationEvidenceCorroborated` requires `order.dueDay === evidence.day`, but every work order created through the public tools carries `dueDay: null`; `log_certification_record` with `fieldId` is always refused. A crop-only farm can never set `recordsComplete` and therefore never earns the premium; only the herd-procedure path (`manage_livestock action=tag_id` → `herd.procedures`) corroborates a record.
  2. **HIGH — `buildObservation` never surfaces certification status, transition stage or premium channels.** The `sales.credentials` slice carries them but is **last** in `SALES_SLICE_PRUNE_ORDER` and the sales projection is capped at 900 characters, so `credentials` is always pruned; `catalogues.channels` publishes only `id/name/channelType/cropIds` and never `requires_certification`.
  3. **MEDIUM — audits never pass.** Complete records skip the audit entirely (`auditCertificationsNight`, `resolveCertificationSale`); `lastAuditPassed` is only ever set by `reinstate_certification`. "Pass an audit" is not a reachable state.
  4. **MEDIUM — `get_certifications` reports `expectedRecords: 0` for a suspended/failed application** (`certificationExpectedRecords` returns 0 unless certified), hiding the records the claim still owes.
  5. **MEDIUM — `sell_spot` / `settle_elevator` / specialty use the raw catalog definitions** instead of `certificationsWithTransitional`, so `ORGANIC_TRANSITIONAL_DEFINITION` is honoured only because the catalog happens to carry the row.
  6. **LOW — a failed Night audit emits no `notices` row.** `get_observation.alerts` returned `[]` after suspension; the agent learns only by calling `get_certifications` / `get_nmp_status`.

## Evidence summary

| Check | Evidence class | Result |
|---|---|---|
| Observation shows certification status / transition / premium channels | `runtime-probed` (seed 1) | **fail** (`credentials` pruned; channels lack `requires_certification`) |
| `apply_certification` exposed and mutates state | `runtime-probed` (seed 1) | pass (fee 60,000c, app created) |
| `ORGANIC_TRANSITIONAL_DEFINITION` honoured by sale path | `runtime-probed` (seed 1) + `source-verified` | pass (9% paid); 3-year organic pays 0 |
| `certificationPremiumPct` live caller multiplies price | `source-verified` + `runtime-probed` | pass |
| `resolveCertificationSale` wired to public sale tools | `source-verified` (7 call sites) | pass |
| Field record corroboration (`log_certification_record` + `fieldId`) | `runtime-probed` (seed 1) | **fail** (`dueDay: null`) |
| Records complete through herd procedures | `runtime-probed` (seed 1) | pass (2 records → `recordsComplete: true`) |
| Caller-supplied price refused | `runtime-probed` (seed 1) | pass (`CALLER_PRICING_IGNORED`) |
| Failed audit suspends and removes premium | `runtime-probed` (seed 1) | pass (suspended, 50,000c fine, premium 0) |
| Decertification closes premium channel | `runtime-probed` (seed 1) | pass (`CERTIFICATION_REQUIRED`) |
| Missed audit draw still withholds premium | `runtime-probed` (seed 1) | pass (`premiumWithheldReason`) |
| Failed audit visible in observation alerts | `runtime-probed` (seed 1) | **fail** (alert list empty) |
| Clean audit "pass" reachable | `source-verified` | **fail** (audit skipped when records complete) |

### Post-implementation evidence summary

| Check | Evidence class | Result |
|---|---|---|
| Observation shows certification status / transition / premium channels | `runtime-probed` (seed 1) | **pass** (`credentialsPresent: true`; channels carry `requiresCertification`) |
| Field record corroboration (`log_certification_record` + `fieldId`) | `runtime-probed` (seed 1) | **pass** (`CERT_FIELD_RECORD` → `OK`, `evidenceFiled: true`) |
| Failed audit visible in observation alerts | `runtime-probed` (seed 1) | **pass** (`certification:CERT-0-90-1:suspended`, `reinstate_certification`) |
| Clean audit "pass" recorded | `runtime-probed` (seed 1) | **pass** (`lastAuditPassed: true`, `auditOutcome: "passed"`) |
| Suspended claim still declares owed records | `runtime-probed` (seed 1) | **pass** (`expectedRecords: 2`) |
| Sale paths use `certificationsWithTransitional` | `source-verified` | **pass** (`certificationDefinitionsFor` in all four crop paths) |

## Report contents

- [01-orientation.md](01-orientation.md) — is certification status, transition stage and premium access visible before sale?
- [02-application.md](02-application.md) — `createCertificationApplication` exposure and state mutation
- [03-transition-definition.md](03-transition-definition.md) — is the transitional profile honoured by the sale path?
- [04-premium-helper.md](04-premium-helper.md) — live callers of `certificationPremiumPct`
- [05-sale-resolution.md](05-sale-resolution.md) — `resolveCertificationSale` at the public sale tools
- [06-audit-failure.md](06-audit-failure.md) — failed audit revokes certificate and premium (seed 1)
- [07-channel-access.md](07-channel-access.md) — decertification closes premium channels
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — does the value land in cash/NAV/standing?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — symbol anchors, contracts and probe transcript
- [probes/probe-certification-premium-season.ts](probes/probe-certification-premium-season.ts) — seed-1 dispatcher probe
- [probes/probe-certification-premium-season.output.jsonl](probes/probe-certification-premium-season.output.jsonl) — raw probe output

## Method

- Docs read: all non-test `lat.md` docs plus `README.md`; focus on
  `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`.
- Runtime probe: `bun prompt_results/agent-sales-readiness-v2/23-certification-premium-farmer/probes/probe-certification-premium-season.ts <ARM>`.
  Eight seed-1 arms: `BASE`, `CERT_PAID_HERD`, `CERT_FIELD_RECORD`, `CERT_NO_RECORDS`,
  `CERT_SKIPPED_DRAW`, `LOCAL_CSA_PAID`, `LOCAL_CSA_FAIL`, `ORGANIC_TRANSITION`.
  The growth phase is fast-forwarded (mature stand, fixed yield, harvest day 265, open work
  window, corn dried to 12%) so the probe can focus on certification; every
  `apply_certification` / `manage_livestock` / `log_certification_record` / `sell_spot` /
  `sell_direct` call is real dispatcher work on unchanged engine code.
- Evidence classes: `source-verified` (file/symbol + live caller chain) and `runtime-probed`
  (seed-1 dispatcher output).
