# Advanced-reproduction farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

The assisted-reproduction loop is substantially live: protocols book and charge, Night resolves timed AI on the recorded AI day, embryo transfer stamps both sides with a unique id, and gestation/birth share the ordinary breeding path. Three source-verified gaps remain: provider-facing closed schemas omit `protocolId` and `donorHerdId`/`recipientHerdId` (AR-01), year-end AI days are clamped to 365 compressing the 7/10/14-day interval (AR-02), and the selected-sire genetics helpers are advisory with no live Night caller (AR-03). **Source-only** audit; no runtime success claimed.

- **Technical support:** Partially functional — protocol/AI/transfer mechanics execute; schema exposure, year rollover and sire wiring are incomplete.
- **Economic viability:** Not verifiable — no assisted-reproduction lens exists in the committed counterfactual set.

## Scope and run parameters

Persona: assisted-breeding technician booking one paid protocol per breedable herd, resolving timed AI, transferring embryos donor→recipient, tracking pending AI to calving. Out of scope: parent selection by index, natural service, pregnancy-check scheduling, marketing. Seed would be `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail); horizon 365 days. **No probe run — runtime not re-probed.**

## Method and evidence labels

Current `lat.md/` implementation-map docs, root `README.md`/`CHANGELOG.md`, and current `src/` registry, schema-fallback, dispatcher, advanced-reproduction, genetics, breeding and invariant symbols were read directly. Prior findings were leads only. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 2 | 1 | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Protocol booking | Partially functional | [stage-2-protocol-booking.md](stage-2-protocol-booking.md) |
| 3 | Timed AI | Partially functional | [stage-3-timed-ai.md](stage-3-timed-ai.md) |
| 4 | Embryo transfer | Partially functional | [stage-4-embryo-transfer.md](stage-4-embryo-transfer.md) |
| 5 | Alerts | Fully functional | [stage-5-alerts.md](stage-5-alerts.md) |
| 6 | Calving | Fully functional | [stage-6-calving.md](stage-6-calving.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **AR-01 (High):** provider-facing closed schemas omit `protocolId`, `donorHerdId`/`recipientHerdId`; only dispatch-side `stringArgAny` admits them.
- **AR-02 (High):** `aiDay` clamps to day 365, compressing the 7/10/14-day AI interval at year end.
- **AR-03 (Medium):** `syncProtocolSireSelection`/`syncProtocolConception` have no live caller; Night uses `semenSku:'standard'`.

## Now-fixed / resolved since prior audits

- Prior "transfer_embryo has no unique transfer id": **resolved** — `id: ET-${yearIndex}-${day}-${recipientHerdId}-${globalTransfers+1}` (`engine/advanced-reproduction.ts:360`).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 2, Medium 1, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
