# Stage 4 — Audit report

The suspected v1 dead seam is partly closed: `chainAuditReport` now has a live production reader in verification, and the `get_chain_audit` tool reads it back. It is still more of a reporting artifact than an input to acceptance or price — the verification gate produces a reported stewardship signal that the scorer refuses to apply to NAV.

## What works

- `chainAuditReport` (`src/farmbench/engine/chain-audit.ts:33-82`) joins every `LIFECYCLE_CHAINS` duty against the latest matching record (`:36-64`) and returns rows, records, a `complete/missing/waived/total` summary (`:66-74`) and last-audit dates (`:79-80`).
- Production caller found: `verificationFieldsFor` (`src/farmbench/engine/verification.ts:534-575`) uses `chainAuditReport(state).summary` (`:547`) to compute `chainDutiesComplete`, `chainDutiesTotal` and `auditReady` (`:566-573`).
- `cleanAuditCreditCents` (`:578-580`) is consumed by `stewardshipSignals` (`scoring.ts:681-697`) and included in `scoreFarmRun` output (`:752`), so the audit is observable in the score card.
- `get_chain_audit` returns the full report with code `OK` (`foundation.ts:741-742`); the observation offers it as an `enablingTool` (`observe-views.ts:646`). [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]

## What is broken or missing for an AI agent

- `StewardshipSignals` is documented as "reported beside profit; **never change the published basis**" (`scoring.ts:646-647`). The audit report therefore cannot improve the realized proceeds the persona is optimizing. (F-01, F-03)
- No sale tool reads `chainAuditReport` or `verificationFieldsFor`; greps across `markets*`, `market-sale-paths.ts`, `elevator.ts`, `logistics.ts` and `registry-livestock-sales.ts` find no `chainAudit` reference. (F-01)
- `auditReady` also requires 100% operations-log coverage and all verification checks `PASS` (`verification.ts:568-573`), so a perfectly traced farm can still earn zero credit for unrelated log gaps; the agent has no single tool that reports which of those gates failed. (F-02)

## How to fix

1. Thread `chainAuditReport(state).summary` into `settledLotPriceCents` and the livestock residue `traceable` decision so the report changes acceptance and cash, not just a side-channel.
2. Either apply `cleanAuditCreditCents` to the NAV fold or rename it to `reportedOnlyCleanAuditCreditCents` so the agent is not misled.
3. Add a `get_audit_readiness` read tool that returns the failed verification/log/chain gates with `enablingTool` hints.

## Evidence

`chain-audit.ts:33-82`; `verification.ts:534-580`; `scoring.ts:646-647,656-664,681-697,718-753`; `foundation.ts:741-742`; `observe-views.ts:630-647`. Probe unavailable (EIO).
