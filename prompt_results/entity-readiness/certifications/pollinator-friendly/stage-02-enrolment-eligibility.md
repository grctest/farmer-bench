# Stage 2 - Enrolment and eligibility

**Verdict: Partial.** `apply_certification` is a real, single-writer, fee-charging handler that refuses ineligible or duplicate applications without mutating state. But the pollinator practice gate is only partly state-derived (a free-text log entry and self-declared spray-ticket fields satisfy it), and `acres` - which sets both the fee and the premium cap - is caller-chosen up to total farm acres rather than eligible habitat acres.

Worked example: seed `1`, `realism_v1`, `standard` opening, 365 days / 1,460 ticks. At opening: `F-001` 40 acres, no stand, no field history, `baseAcres` soybean 16, cash 10,000,000 cents.

## Evidence matrix

| Gate | Reality | Evidence | Class |
|---|---|---|---|
| Exposed | `apply_certification` at order 75, domain `certification`, phase `M/A/E`, hand-written closed schema. | `src/farmbench/tools/registry/certification.ts:79-102` | source-verified |
| Reachable - prerequisites | No `available` predicate, no prerequisite domain, no inventory/cash precheck beyond `finance.cashCents`. | `src/farmbench/tools/registry/certification.ts:103-197` | source-verified |
| Reachable - state at opening | Pollinator habitat check fails at opening (no covered stand and no covered history), so the agent must first grow a covered crop; the opening has no seed inventory, so seed must be ordered. | `src/farmbench/engine/certifications.ts:490-505`; `src/farmbench/engine/scenario.ts:198-221,707-750,793-796` | source-verified |
| Gated by state - acres | `acres` defaults to `totalAcres` and only has to be `> 0` and `<= totalAcres`; it is not tied to acres of eligible crop or habitat. | `src/farmbench/tools/registry/certification.ts:137-152` | source-verified |
| Gated by state - crops | Habitat requires a covered crop stand or covered field history on some field. | `src/farmbench/engine/certifications.ts:491-498` | source-verified |
| Gated by state - practice | Requires a completed spray order with ticket fields, **or** an agent-filed operations-log entry whose action contains "habitat", **or** an ecosystem record whose practice contains "habitat". | `src/farmbench/engine/certifications.ts:506-515,373-433` | source-verified |
| Gated by state - prior enrolment | Any same-certification application whose clock status is not `expired` returns `ALREADY_ENROLLED`. | `src/farmbench/tools/registry/certification.ts:122-136` | source-verified |
| Published fee | `round(fee_cents_per_acre * acres)` = 40,000 cents at 40 acres; ledger `marketing` debit / `cash` credit; `finance.cashCents` resynced from the ledger. | `src/farmbench/engine/certifications.ts:852-888`; `src/farmbench/tools/registry/certification.ts:188-230` | source-verified |
| Dated status recorded once | `startedAt` and `certifiedAt` persist; the result publishes fee, transition, days remaining, premium and expected records but not the dates. | `src/farmbench/engine/state/compliance-state.ts:19-36`; `src/farmbench/tools/registry/certification.ts:232-251` | source-verified |
| Rejection posts nothing | Every rejection branch returns the original `state`; no ledger or certification write occurs. | `src/farmbench/tools/registry/certification.ts:115-197` | source-verified |
| Observable | `get_certifications` publishes program terms; `FIELD_PRACTICE_INELIGIBLE` returns the engine `reason` but no enabling tool. | `src/farmbench/tools/registry/certification.ts:180-187,400-432` | source-verified |

## Trace

| Element | Value |
|---|---|
| Public tool/action | `apply_certification` (`action: apply_certification`). |
| Exact schema | `{certification?, certificationId?, certification_id?, program?, acres?, confirm?, answers?, notes?}` with `additionalProperties: false`; `acres` number `exclusiveMinimum: 0`. |
| Registration / availability | `certificationToolEntries[0]`, order 75, phase `M/A/E`, no `available` predicate (`src/farmbench/tools/registry.ts:173`). |
| Handler | `apply_certification.invoke` (`src/farmbench/tools/registry/certification.ts:103-252`). |
| Engine mutation | `createCertificationApplication` (`certifications.ts:852-888`), `certificationPracticeReady` (`441-524`), `postLedgerEntry`, `accountBalanceCents`. |
| Scheduler / Night caller | None for enrolment; the Night audit later reads the persisted application through `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:132-144`). |
| Persisted state | `extendedSystems.certifications.applications[]`; ledger posting `marketing`/`cash`. |
| Invariants | `assertCertifications` validates id uniqueness, status vocabulary, acres > 0, safe-integer fee/recordCount, clock dates, bounded records (`src/farmbench/engine/state/invariants-extra.ts:899-955`). |
| Observation / alert | `sales.credentials.certifications[]`; reinstatement deadline if suspended (`src/farmbench/engine/observe-alerts.ts:759-782`). |
| Ledger / NAV | Fee debits `marketing` and credits `cash`; `certificationNavCents` later adds the fee back in holding NAV (`src/farmbench/engine/scoring.ts:861-870`). |
| Source symbols | `apply_certification`, `certificationPracticeReady`, `certificationLowDriftTicketRecorded`, `certificationHabitatWorkRecorded`, `createCertificationApplication`. |
| Evidence class | source-verified; runtime behavior **not re-probed**. |

## Findings

- **PF-N5 (High)** - the habitat-work half of the practice gate accepts any agent-filed operations-log entry whose action text contains "habitat"; machine-filed entries from completed work orders are explicitly excluded by the `filedByAgent` check.
- **PF-N6 (Medium)** - the low-drift half accepts caller-declared `bufferM`, `stopRule` and `readBack.confirmed` without checking the buffer against the actual setback or the read-back against persisted evidence.
- **CER-02 (High)** - the caller-chosen `acres` is the premium cap as well as the fee basis, and the cap is applied per sale (see stage 4).
- **PF-N4 (Low)** - the success payload gives `annualRecordRequirement` and `expectedRecords` but not the consequence (premium withheld without records) or the practice predicate, and the schema advertises `notes`, which the handler never reads or echoes.
