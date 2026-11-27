# Verification — The high-input premium flower farmer (protected, irrigated, contracted stems)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Evidence labels actually used

- **source-verified** — symbol read and traced in the current working tree during this audit.
- **committed-artifact** — dated repository artifact read (`README.md:3` reference-year figures, `CHANGELOG.md:7` flower-enterprise entry).
- **historical** — prior `agent-readiness-v6` report used only as a lead, never as current status.
- **runtime-probed** — **none**. No dispatcher probe, CLI run, `bun test`, check chain or model provider was run.

## Claim verification

| Claim | Label | Basis |
|---|---|---|
| Flower transplant compatibility | absent | engine/transplants.ts:15-50 |
| Protected structure and greenhouse paths | source-verified | protected-cultivation.ts; greenhouse-climate.ts |
| Flower pollination factors | source-verified | engine/bees.ts:529-530 |
| Flourist recurring bunch contract | source-verified | specialty-contracts.ts:938-965 |
| Premium payback | not runtime-probed | no paired dispatcher run |
| Published reference profitability | committed-artifact | README.md:3 |
| Old audit finding set | historical | superseded by current source |

## Stage coverage

1. Orientation — stage document with evidence matrix written.
2. Transplants — stage document with evidence matrix written.
3. Protection and climate — stage document with evidence matrix written.
4. Irrigation and fertility — stage document with evidence matrix written.
5. Bloom pollination — stage document with evidence matrix written.
6. Premium cutting and grading — stage document with evidence matrix written.
7. Cooling and florist contracts — stage document with evidence matrix written.
8. Profit and payback — stage document with evidence matrix written.

## Not proven by this audit

No claim of runtime success, dispatcher path completion, 365-day terminal state, persona profitability, grade-price realization under a fixed seed, or year-boundary survival is made. Source-derived arithmetic (for example, catalog cut-window and GDD relationships) can show tightness or absence of a symbol but cannot establish that a dispatcher call succeeds.

## No modifications

No source, test, config, `lat.md/`, benchmark golden/reference artifact or other audit folder was modified. Deliverables were written only to this scenario folder.
