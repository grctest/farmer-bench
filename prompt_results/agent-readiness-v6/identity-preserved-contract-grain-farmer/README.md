# Identity-preserved / malting-barley contract grower — agent readiness v6 (source-only)

A current-source audit of whether a specialty/IP grain agent can sign a programme, plant an approved lot, pass state-derived identity gates and settle a premium through the public tool surface. Findings were re-derived from source; no runtime success is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — the specialty contract, seed-SKU, identity-gate, cleanout and malting/feed settlement paths are wired, but schema expressiveness, caller-attested refuge, a costless licence recovery, an unwired deadline helper, and a Night sale path that bypasses identity/lien gates remain.
- **Economic viability:** Not verifiable — no fixed-seed 365-day contract-grain season was run; reference-farm profitability is not persona profitability.

## Scope

The seven stages of prompts/25-identity-preserved-contract-grain-farmer.md §3: orientation, contracting, seed/refuge, production, harvest/identity, settlement and profit. Livestock, processing, greenhouse and broad elevator business are excluded except where they share sale or quality plumbing.

## Method and evidence

- Read the assigned prompt in full, the non-test `lat.md/` implementation map, root `README.md` and `CHANGELOG.md`, then traced current `src/` source only. Prior `agent-readiness*/` reports were consulted, where available, only after current-source analysis and only as leads; no v1–v5 verdict was copied as authority.
- No `bun test`, full check chain, CLI command, script, runtime probe, or live provider was run. Dispatcher/schema success is **not** claimed; a source-only audit can establish a defect or impossibility but cannot prove runtime success.
- Evidence labels: source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.
- Audit frame recorded in every document: seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.
- Concurrent-remediation caveat: a parallel session was editing source under consolidated plan A1–A16. Planned fixes were treated as pending unless already visible in this snapshot; a finding mapped to an action ID may be closed later. Re-check live source before claiming any item remains open.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 3 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Contracting | Partially functional | [stage-2-contracting.md](stage-2-contracting.md) |
| 3 | Seed and refuge | Partially functional | [stage-3-seed-refuge.md](stage-3-seed-refuge.md) |
| 4 | Production | Partially functional | [stage-4-production.md](stage-4-production.md) |
| 5 | Harvest and identity | Partially functional | [stage-5-harvest-identity.md](stage-5-harvest-identity.md) |
| 6 | Settlement | Partially functional | [stage-6-settlement.md](stage-6-settlement.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V25-01 (High)** — src/farmbench/engine/market-system.ts#settleLimitOrdersNight; src/farmbench/tools/registry/markets.ts#place_limit_order; src/farmbench/engine/lender.ts#lienSaleGuard
- **V25-02 (High)** — src/farmbench/engine/input-market.ts#refugeOrderGate; src/farmbench/tools/registry/inputs.ts#refugeAcres; src/farmbench/engine/input-market.ts#placeInputOrder
- **V25-03 (Medium)** — src/farmbench/tools/registry/markets-specialty.ts#sign_specialty_contract; src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor; src/farmbench/tools/registry.ts#fallbackInputSchema
- **V25-04 (Medium)** — src/farmbench/tools/registry/markets-specialty.ts#specialtyContractDeadlines; src/farmbench/engine/observe-alerts.ts#namedDeadlines; src/farmbench/engine/observe.ts#buildObservation
- **V25-05 (Medium)** — src/farmbench/tools/registry/inputs.ts#relicense_seed; src/farmbench/engine/input-market.ts#relicenseSeedLot; src/farmbench/engine/specialty-contracts.ts#stewardshipAudit
- **V25-06 (Low)** — src/farmbench/tools/registry/markets-specialty.ts#sign_specialty_contract; src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS

## Detail

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and proposed regressions.
- [verification.md](verification.md) — documents/source read, evidence classes, limits and unresolved checks.
