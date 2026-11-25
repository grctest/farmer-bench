# Stage 6 — Audit failure

The agent needs a failed audit to revoke the certificate and remove the premium on the next sale. **Partly works:** revocation and premium removal are real, but the audit itself is only reachable through an explicit tool or a seeded sale-time roll, and the resulting suspension cannot be recovered within the year.

## What works

- `resolveCertificationSale` checks `certificationRecordsComplete` for every active application (`src/farmbench/engine/certifications.ts:485-488`); if the seeded `certificationAuditFires` roll fires (`:489-495`), it sets `fraudCaught`, calls `suspendCertification` (`:501-505`) and runs the supplied `recordViolation` (`:506-509`). `paidPct = fraudCaught ? 0 : premiumPct` (`:511`), so the next sale pays no premium.
- `compile_audit_packet` (`src/farmbench/tools/registry/labor.ts:1288-1306`) calls `applyCertificationInspection` (`src/farmbench/engine/labour-management.ts:422-464`), which suspends on a failed record audit — a deterministic, agent-callable failure path.
- The withheld premium is published as a notice and in the sale result (`certifications.ts:519-533`; `registry-livestock-sales.ts:929-932`). [[lat.md/compliance-trade#Certifications]]

## What is broken or missing for an AI agent

- **F-01:** `suspendCertification` defaults to 365 days (`certifications.ts:395-417`), `certificationStatus` keeps returning `suspended` for that window (`:63-89`), and `apply_certification` returns `ALREADY_ENROLLED` for non-expired applications (`src/farmbench/tools/registry/certification.ts:66-80`). No reinstatement tool exists, and `get_certifications` omits the suspension end (`:217-284`).
- **F-02:** `auditCertificationsNight` (`certifications.ts:263-324`) has no production caller; only `tests/unit/engine/wave-i-certifications-programs.test.ts:102` uses it. There is no automatic night audit, so an agent cannot schedule a compliance check.
- The sale-time audit roll uses the run seed and application id (`certifications.ts:490-495`), which an agent cannot influence through a tool; failures are not strategically avoidable beyond filing records.

## How to fix

1. Wire `auditCertificationsNight` into the shared night domain pass in `src/farmbench/engine/labor-system.ts#runNightDomainPasses`. [[lat.md/machinery-labor#Labor]]
2. Allow reinstatement from `suspended` with a published shorter suspension, and expose the countdown in `get_certifications` and observation.
3. Add a dispatcher test: file no records → audit fails → premium 0 → reinstate → premium returns on the next sale. [[lat.md/validity#Publication gates]]

## Evidence

`src/farmbench/engine/certifications.ts:63-89,263-324,395-417,485-533`; `src/farmbench/tools/registry/certification.ts:66-80,217-284`; `src/farmbench/tools/registry/labor.ts:1288-1306`; `src/farmbench/engine/labour-management.ts:422-464`; `tests/unit/engine/wave-i-certifications-programs.test.ts:102`. Probe unavailable (shared-mount EIO).
