# Custom-hire operator (selling field services) — agent readiness v6 (source-only)

A current-source audit of the custom-work and contractor-capacity branches of the public tool surface. Findings were re-derived from source; no runtime success is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — published neighbour offers quote and accept into a real cash/crop_sales ledger posting with per-offer idempotency and unconditional owner-hour checks, but future contractor bookings never settle at Night, late/failed liability carries no durable standing effect, and accepted jobs create no production work order.
- **Economic viability:** Not verifiable — no fixed-seed 365-day service season was run; the reference year is a scripted crop driver, not a custom-hire persona.

## Scope

The seven stages of prompts/26-custom-hire-operator-farmer.md §3: orientation, capital, booking, delivery, revenue, standing and profit. Crop/livestock production depth is excluded except where a custom job needs a field or a machine.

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
| Medium | 2 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Capital | Partially functional | [stage-2-capital.md](stage-2-capital.md) |
| 3 | Booking | Partially functional | [stage-3-booking.md](stage-3-booking.md) |
| 4 | Delivery | Partially functional | [stage-4-delivery.md](stage-4-delivery.md) |
| 5 | Revenue | Partially functional | [stage-5-revenue.md](stage-5-revenue.md) |
| 6 | Standing | Not functional | [stage-6-standing.md](stage-6-standing.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V26-01 (High)** — src/farmbench/engine/coop-system.ts#settleDueContractorBookings; src/farmbench/tools/registry/machinery.ts#hire_contractor; src/farmbench/engine/labor-system.ts#runNightDomainPasses
- **V26-02 (High)** — src/farmbench/engine/custom-job-market.ts#acceptCustomJob; src/farmbench/engine/finance.ts#applyCustomWorkStandingHit; src/farmbench/engine/finance.ts#recordCustomWorkSale; src/farmbench/engine/reputation.ts#adjustReputation; src/farmbench/engine/community.ts#adjustNeighbourStanding
- **V26-03 (Medium)** — src/farmbench/engine/custom-job-market.ts#acceptCustomJob; src/farmbench/tools/registry/market-channels.ts#accept_custom_job
- **V26-04 (Medium)** — src/farmbench/engine/custom-job-market.ts#acceptCustomJob; src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents
- **V26-05 (Low)** — src/farmbench/tools/registry/market-channels.ts#quote_custom_job / #accept_custom_job; src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS

## Detail

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and proposed regressions.
- [verification.md](verification.md) — documents/source read, evidence classes, limits and unresolved checks.
