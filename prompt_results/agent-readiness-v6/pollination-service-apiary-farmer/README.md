# Pollination-service apiary farmer — agent-readiness v6 audit (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** rent-out revenue resolved; cancel path unreachable (F100-02) and description drift (F100-03). **Still open:** F100-02 Medium; F100-03 Low. **Resolved since prior audit:** F100-01, booking-fee settlement, settlementDueDay, fieldId seams.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** Offers, colony reservation, calibrated fees, bloom delivery and booking-fee fallback are live and state-bound, and the prior revenue-direction defect is now **fixed** (rent-out contracts post cash/revenue). Two gaps remain: `cancel_contract` is implemented but not routed through the public tool, and the tool description does not disclose the contract sub-API. **Technical support:** partial — 1 Medium, 1 Low open; 1 High + 3 others resolved. **Economic viability:** **Not verifiable** — no authorized fixed-seed run; no claim of persona profitability.

## Audit basis (recorded persona parameters)

- Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28); prior folder authored at `b22a8a34`. Every finding/status re-opened at current HEAD.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)` — recorded parameters only; no season executed.
- No `bun test`, full check chain, live model, or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = `lat.md`/CHANGELOG (dated). **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Contract exposure | Schema admits actions/keys; router incomplete, description drift | source-verified | F100-02, F100-03 |
| 2. Colony reservation | Own colonies reserved/briefed; release path unreachable | source-verified | F100-02 |
| 3. Fee authority | Live calibrated fee; caller cannot override | source-verified | none |
| 4. Yield contribution | Bloom factor + booking share live; revenue now posts correctly | source-verified | none (F100-01 resolved) |
| 5. Recurrence/invariants | One contract/year; invariants live | source-verified | none |

## Open findings

- **F100-02 (Medium)** — `cancel_contract` is implemented but not in the `invokeApiaryTool` routing set, so the public `manage_bees` tool cannot reach cancellation/release.
- **F100-03 (Low)** — `apiaryToolEntries` description discloses only "list and accept seasonal pollination offers"; `inspect_contracts`, `cancel_contract`, `offerId`, `hiveCount` are undiscoverable.

## Now-fixed / resolved since prior audit (source-verified)

- **F100-01 (prior High) — RESOLVED.** `bees.ts` now branches on `contract.direction === 'rent-out'` (`:1553-1557`): rent-out settlements accumulate `pollinationRevenueCents` and post `debit cash / credit custom_work` (`:1613-1630`); hired-in contracts accumulate `pollinationCostCents` and keep the expense posting (`:1632-1650`). `finance.cashCents` is synced via `accountBalanceCents` (`:1737-1743`). The advertised per-hive fee now has a live revenue path; no runtime probe performed.
- **No-delivery booking fee** — `settlementKind:'booking'`, `settlementNote`, calibrated band/midpoint at `bees.ts:1537-1599` (wave-1 fix) still present.
- **Accept-contract deadline observability** — `settlementDueDay` at `registry-apiary-contracts.ts:472`.
- **Live colony briefing** — `fieldId` stamped on `apiarySeams` at signing (`registry-apiary-contracts.ts:443-457`).

Full traces: `stage-1-contract-exposure.md` … `stage-5-recurrence-and-invariants.md`, `findings-and-fixes.md`, `verification.md`.