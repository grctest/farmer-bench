# Audit — certification-premium farmer

**Lens.** active certification multiplies sale price while a failed audit must remove it

**Verdict.** MOSTLY WORKS — application, status, premium and audit revocation are live across crop, livestock and specialty sale paths; the weaknesses are evidence quality (proxy counterfactual) and deterministic audit observability.

## Scope

Autonomous single-agent audit of whether this narrow sales/valuation mechanic is exposed, reachable and functionally settled through the public tool surface over a 365-day season. Farming life, succession, and out-of-lens enterprises are excluded. Every documented mechanic was treated as suspect until a live caller and a cash/receivable/NAV/buyer-standing effect were traced.

## Design docs read

`lat.md/compliance-trade.md#Certifications`, `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/community-welfare.md#Counterparty reputation`.

README.md and the non-test `lat.md/` corpus were read for world/phase-clock/settlement intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Stage index

- [Stage 1 — Orientation — certification status and premium channels](stage-01-orientation.md)
- [Stage 2 — Application](stage-02-application.md)
- [Stage 3 — Transition definition](stage-03-transition-definition.md)
- [Stage 4 — Premium helper](stage-04-premium-helper.md)
- [Stage 5 — Sale resolution](stage-05-sale-resolution.md)
- [Stage 6 — Audit failure](stage-06-audit-failure.md)
- [Stage 7 — Channel access](stage-07-channel-access.md)
- [Stage 8 — Settlement and evidence](stage-08-settlement-and-evidence.md)

- [Findings and fixes](findings-and-fixes.md)

## Top findings

- **Medium** — Lens counterfactual is a synthetic corn premium
- **Medium** — Failed-audit path is seeded but not deterministically requestable or observable
- **Low** — Certification status on livestock product sales prices on `cropId:productId`

## How results were obtained

- **Source-verified:** exact `file:line` citations and live-caller chains, from current `src/` (not from prior audit folders).
- **Runtime-probed:** the fixed-seed 365-day year was reproduced byte-for-byte and a pure-helper probe confirmed certification definitions; the seed-1 driver did not apply for certification, so no certified sale was dispatcher-observed by this audit.
- **Artifact-backed:** committed `docs/reference/scripted-year-baseline.json` values, replayed by `reference:check` but not re-run by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local snapshot due to mount EIO. The seed-1 year did not apply for certification and no failed audit was dispatcher-observed; the committed lens delta is seed 3 and proxy-based.
