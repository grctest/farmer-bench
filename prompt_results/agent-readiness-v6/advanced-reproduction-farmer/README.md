# Advanced-reproduction farmer — agent readiness v6 (source-first re-audit)

## Overall verdict: Partially functional

The three sync protocols, timed-AI Night resolution, embryo transfer and alerts are implemented with a live Night caller, balanced fees, seeded conception and persisted records. Two defects block a clean end-to-end read: the provider-facing schemas for `schedule_sync_protocol`/`transfer_embryo` do not admit the handler's `protocolId`/`donorId`/`recipientId` identifiers, and `Math.min(365, day + daysToAi)` compresses a protocol booked near year end into day 365 of the same year instead of rolling the AI date into the next year. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — Night and transfer mechanics are live; schema exposure and AI-date rollover are defective.
- ** Economic viability:** Not verifiable — no authorized fixed-seed counterfactual; committed reference seeds 1–3 are unprofitable (committed-artifact).

## Scope and run parameters

Persona: assisted-breeding technician booking one paid protocol per breedable herd, resolving timed AI on the conception stream, transferring embryos donor→recipient and tracking pending AI to calving. Out of scope: parent selection by index, natural service, marketing, household/succession. Default `standard` detail; `realism_v1` adds cohort/individual detail. Horizon 365 days. Any authorized probe would use `--seed 1`; **no probe was run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md` and current `src/` registries, schema fallbacks, advanced-reproduction engine, genetics helpers, labour Night system, observe and settlement code were traced. Prior audits were historical leads only. No `bun test`, check chain, CLI, provider or probe was run. Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Protocol booking | Partially functional | [stage-2-protocol-booking.md](stage-2-protocol-booking.md) |
| 3 Timed AI | Partially functional | [stage-3-timed-ai.md](stage-3-timed-ai.md) |
| 4 Embryo transfer | Partially functional | [stage-4-embryo-transfer.md](stage-4-embryo-transfer.md) |
| 5 Alerts | Fully functional | [stage-5-alerts.md](stage-5-alerts.md) |
| 6 Calving | Partially functional | [stage-6-calving.md](stage-6-calving.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **AR-01 (High):** provider-facing `inputSchema` for both new tools omits `protocolId`, `donorId`/`donorHerdId`, `recipientId`/`recipientHerdId`.
- **AR-02 (High):** `aiDay: Math.min(365, clock.day + profile.daysToAi)` compresses year-end protocols.
- **AR-03 (Medium):** `syncProtocolSireSelection`/`syncProtocolConception` have no live caller; the Night path calls `conceptionProbability` directly with `semenSku:'standard'`.
- **AR-04 (Low):** no assisted-vs-omitted profitability counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
