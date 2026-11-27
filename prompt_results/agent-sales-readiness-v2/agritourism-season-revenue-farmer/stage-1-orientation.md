# Stage 1 — Orientation

Intent: the status/offer tool must disclose offerings, season, headcount gate and the policy requirement (`lat.md/enterprise-economics#Diversified enterprises`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable — injected `EIO` aborted each attempt before dispatch. Source-verified only.

**Source symbols inspected:** `AGRITOURISM_OFFERINGS` (`engine/diversified-enterprises.ts:30-71`), `get_enterprise_status` and `offer_agritourism` tool definitions (`tools/registry/diversification.ts:96-129`, `:~600-620` for status), `diversificationToolEntries` (`:92`; registered `tools/registry.ts:187`).

- The status tool publishes `offerings: AGRITOURISM_OFFERINGS` (`:612`), so an agent sees price/head, labour minutes, max heads, season window and standing delta for each offering before booking.
- The `offer_agritourism` description names all four offerings and states the season and daily-headcount bounds (`:100-101`). The policy requirement is disclosed through the failure response `INSURANCE_REQUIRED` with `enablingTool: 'enroll_non_crop_policy'` (`diversified-enterprises.ts:443-450`), not in the status payload itself (F-02, Low).
- Observation `buildObservation` (`engine/observe.ts:2280`) does not add an agritourism slice; the dedicated status tool is the discovery surface. It is read-only and moves no cash.

**Verdict:** `works` for offerings/season/headcount disclosure; policy requirement observable only by attempting the gate.

**Findings:** F-02.
