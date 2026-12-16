# Findings and fixes - `certification_auditor`

## CERT-A1 - The auditor cannot be hired or scheduled by the agent (Medium)

- Evidence: No `hire_inspector` tool exists (verified absence), so the audit arrives as a seeded event and the agent can only prepare records, not book the auditor.
- Fix: If that is intended, say so in the certification status description; otherwise add a scheduling tool with a fee and lead time.
- Positive regression: Status explains that audits are seeded and lists the records needed.
- Negative regression: Repeated readiness requests do not create extra audits.
