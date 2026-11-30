# Verification — Certification auditor (program relationship) (re-run 2026-11-28)

## Method

Source-first audit of current `src/` (HEAD) and current `lat.md/`. Design docs were read first for intent; every claimed gap was then re-derived from the current owner of each symbol (split/moved symbols were traced to their live owner). No `bun test`, no full check chain, no live model provider and no fixed-seed public-dispatcher probe were run.

**Persona parameters:** seed `rerun3-cert-20261128` (recorded, not executed), current default ruleset/calibrated tables, opening scenario with fields/herds and one short-transition plus one long-transition program, horizon 365 days (yearIndex 0), seeded audit survived and a certified sale attempted. No dispatcher probe authorized.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Verification matrix

| Claim probed | Current source anchor | Result | Evidence |
|---|---|---|---|
| Six programs with published terms | certifications.ts#CertificationDefinition; catalog | Confirmed | source-verified |
| No hire_inspector tool | src/ scan | Confirmed — H-1 | source-verified |
| Seeded audit draw | certifications.ts#certificationAuditFires:477 | Confirmed | source-verified |
| Night audit runner | certifications.ts#auditCertificationsNight:592; lending-night.ts:132 | Confirmed | source-verified |
| Daily-changing audit marker | certifications.ts:499-500,677-680 | Confirmed — M-1 | source-verified |
| Record completeness + suspension + fraud fine | certifications.ts:805,510,660 | Confirmed | source-verified |
| Certified sale resolution | certifications.ts#resolveCertificationSale:899 | Confirmed — L-3 outlet gate | source-verified |
| Dispatcher path success | none | Not re-probed | runtime not probed |

## Verdict reconciliation

**Verdict: Partially functional.** Six programs, seeded audits, record-completeness suspension, reinstatement and certified-sale resolution are live; there is no bookable inspector, the nightly audit marker re-draws daily, and local_csa needs an outlet flag.

Per-acre cost vs certified premium is not proven by a single seed; no fixed-seed dispatcher probe was authorized.

## Not-reproduced / resolved findings

none

## Runtime status

**Not re-probed.** No dispatcher run was authorized; source-derived arithmetic is used only where it proves an impossibility, never to claim runtime success. Any committed artifact cited in a stage doc is dated evidence, not proof of today's behavior.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — No bookable inspector; nightly audit marker re-draws daily; `local_csa` needs an outlet flag.
