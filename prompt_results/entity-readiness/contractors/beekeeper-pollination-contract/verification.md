# Verification — Beekeeper pollination contract (re-run 2026-11-28)

## Method

Source-first audit of current `src/` (HEAD) and current `lat.md/`. Design docs were read first for intent; every claimed gap was then re-derived from the current owner of each symbol (split/moved symbols were traced to their live owner). No `bun test`, no full check chain, no live model provider and no fixed-seed public-dispatcher probe were run.

**Persona parameters:** seed `rerun3-bee-20261128` (recorded, not executed), current default ruleset/calibrated tables, opening scenario with a pollination-sensitive crop and a living neighbour apiary, horizon 365 days (yearIndex 0), one POLL offer accepted for the target year. No dispatcher probe authorized.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Verification matrix

| Claim probed | Current source anchor | Result | Evidence |
|---|---|---|---|
| Neighbour apiary identity (Willow Creek, beekeeper, 0.6km, standing 50), not bookable | registry-apiary-contracts.ts#manageApiaryContracts | Confirmed | source-verified |
| Offers/accept/inspect provider-visible | registry-apiary-contracts.ts | Confirmed | source-verified |
| Acceptance reserves colonies onto field | registry-apiary-contracts.ts:422-466 | Confirmed | source-verified |
| Fee at acceptance | registry-apiary-contracts.ts:316-474 | Absent — H-1 | source-verified |
| Risk strings published | registry-apiary-contracts.ts:132,211 | Confirmed | source-verified |
| Risk strings price the fee | bees.ts:1536-1599 | Note only — H-2 | source-verified |
| Offer generator owner | registry-apiary-contracts.ts:67 | Tool-layer private — L-1 | source-verified |
| Dispatcher path success | none | Not re-probed | runtime not probed |

## Verdict reconciliation

**Verdict: Partially functional.** Offers, acceptance, colony seams and Night settlement are live; no fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer rather than `bees.ts`.

Fee = calibrated per-hive × fulfilled colonies × delivery factors (or a booking share). Yield response is live; season-level value not proven. No fixed-seed dispatcher probe was authorized.

## Not-reproduced / resolved findings

none

## Runtime status

**Not re-probed.** No dispatcher run was authorized; source-derived arithmetic is used only where it proves an impossibility, never to claim runtime success. Any committed artifact cited in a stage doc is dated evidence, not proof of today's behavior.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — No fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer.
