# Audit — identity-preserved-settlement farmer

**Lens.** conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed

**Verdict.** MOSTLY WORKS — all gates are consumed and fail closed with a capped premium and failed-lot discount; the committed mechanic scenario and lens counterfactual are, however, spot-grain/market-premium proxies rather than real IP settlement.

## Scope

Autonomous single-agent audit of whether this narrow sales/valuation mechanic is exposed, reachable and functionally settled through the public tool surface over a 365-day season. Farming life, succession, and out-of-lens enterprises are excluded. Every documented mechanic was treated as suspect until a live caller and a cash/receivable/NAV/buyer-standing effect were traced.

## Design docs read

`lat.md/compliance-trade.md#Specialty contracts and identity preservation`, `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/catalog-domains.md#Products, markets, and finance`.

README.md and the non-test `lat.md/` corpus were read for world/phase-clock/settlement intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Stage index

- [Stage 1 — Orientation — contract terms, gates and sample status](stage-01-orientation.md)
- [Stage 2 — Contract and tool exposure](stage-02-contract-and-tools.md)
- [Stage 3 — Identity gates](stage-03-identity-gates.md)
- [Stage 4 — Premium](stage-04-premium.md)
- [Stage 5 — Failed lot](stage-05-failed-lot.md)
- [Stage 6 — Gate independence](stage-06-gate-independence.md)
- [Stage 7 — Settlement path](stage-07-settlement-path.md)
- [Stage 8 — Settlement and evidence](stage-08-settlement-and-evidence.md)

- [Findings and fixes](findings-and-fixes.md)

## Top findings

- **High** — Committed `specialty_ip_malting_sale` scenario does not exercise specialty settlement
- **Medium** — Lens counterfactual is a synthetic corn IP premium
- **Low** — Per-gate pass/fail is not surfaced in buildObservation

## How results were obtained

- **Source-verified:** exact `file:line` citations and live-caller chains, from current `src/` (not from prior audit folders).
- **Runtime-probed:** the fixed-seed 365-day year was reproduced byte-for-byte and pure-helper probes resolved the premium/discount arithmetic; no sign/document/sample/settle specialty sequence was dispatcher-observed in the seed-1 crop-only year.
- **Artifact-backed:** committed `docs/reference/scripted-year-baseline.json` values, replayed by `reference:check` but not re-run by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local snapshot because of mount EIO. No dispatcher-level sign/document/sample/settle sequence was observed in the seed-1 year; both published evidence lanes for this persona are proxies.
