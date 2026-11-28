# Advanced-reproduction farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Sync protocols (`ovsynch`, `presynch`, `co_synch`) and embryo transfer are registered, reachable, priced, capped and seeded, with a live Night timed-AI pass and pending-AI alerts. Current source still blocks the provider surface: the exported closed schema omits `protocolId`, `donorHerdId` and `recipientHerdId`, and the AI date is clamped to day 365 so a year-end protocol loses its 7/10/14-day interval. Selected-sire genetics helpers remain advisory. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — booking, transfer, Night conception and alerts execute; schema parity and year-boundary timing are defective.
- **Economic viability:** Not verifiable — no authorized fixed-seed counterfactual; reference seeds 1–3 unprofitable (README.md:3, committed-artifact).

## Scope and run parameters

Persona: assisted-breeding technician booking one paid protocol per breedable herd, resolving timed AI on the conception stream, transferring embryos, tracking pending AI to calving. Out of scope: mate selection, natural service, pregnancy-check scheduling, marketing, household/succession. Default `standard` detail; `realism_v1` adds cohort/individual detail. Horizon 365 days. Probe seed would be `--seed 1`. **No probe run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt, non-test `lat.md/` implementation-map docs, `README.md`/`CHANGELOG.md` and current `src/` registry, dispatcher, advanced-reproduction, genetics, breeding, labor/systems, observe, ledger and invariants symbols were read directly. Prior findings were historical leads. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Protocol booking | Partially functional | [stage-2-protocol-booking.md](stage-2-protocol-booking.md) |
| 3 Timed AI | Partially functional | [stage-3-timed-ai.md](stage-3-timed-ai.md) |
| 4 Embryo transfer | Partially functional | [stage-4-embryo-transfer.md](stage-4-embryo-transfer.md) |
| 5 Alerts | Fully functional | [stage-5-alerts.md](stage-5-alerts.md) |
| 6 Calving | Fully functional | [stage-6-calving.md](stage-6-calving.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **AR-01 (High):** exported closed schemas omit `protocolId`/`protocol_id`, `donorHerdId`, `recipientHerdId` although handlers read them (source-verified).
- **AR-02 (High):** `aiDay: Math.min(365, clock.day + profile.daysToAi)` compresses year-end intervals instead of rolling into the next year (source-verified).
- **AR-03 (Medium):** `syncProtocolSireSelection`/`syncProtocolConception` have no live caller; Night uses `semenSku:'standard'` (source-verified).
- **AR-04 (Low):** no assisted-vs-omitted counterfactual; seeds 1–3 unprofitable (committed-artifact).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
