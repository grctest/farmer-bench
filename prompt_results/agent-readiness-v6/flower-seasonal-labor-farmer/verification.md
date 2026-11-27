# Verification — The flower seasonal-labor farmer (peak cutting crew and delivery commitments)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Evidence labels actually used

- **source-verified** — symbol read and traced in the current working tree during this audit.
- **committed-artifact** — dated repository artifact read (`README.md:3` reference-year figures, `CHANGELOG.md:7` flower-enterprise entry).
- **historical** — prior `agent-readiness-v6` report used only as a lead, never as current status.
- **runtime-probed** — **none**. No dispatcher probe, CLI run, `bun test`, check chain or model provider was run.

## Claim verification

| Claim | Label | Basis |
|---|---|---|
| Hiring/ramp/fatigue paths live | source-verified | labour-management.ts; labour-ramp.ts; workforce.ts:1114 |
| Fatigue changes flower lot value | source-verified | crop-completion.ts:1359; workforce.ts:1114 |
| Per-cut labour charge | absent | crop-completion.ts:1250-1435 |
| Florist slot shortfall pricing | source-verified | specialty-contracts.ts:938-965; markets-specialty.ts |
| Persona profit | not runtime-probed | no dispatcher run |
| Published reference profitability | committed-artifact | README.md:3 |
| Old audit finding set | historical | superseded by current source |

## Stage coverage

1. Orientation — stage document with evidence matrix written.
2. Peak hiring — stage document with evidence matrix written.
3. Scheduling cuts — stage document with evidence matrix written.
4. Crew development — stage document with evidence matrix written.
5. Fatigue, PPE, and safety — stage document with evidence matrix written.
6. Payroll and compliance — stage document with evidence matrix written.
7. Per-cut cost and delivery commitments — stage document with evidence matrix written.
8. Profit and repeatability — stage document with evidence matrix written.

## Not proven by this audit

No claim of runtime success, dispatcher path completion, 365-day terminal state, persona profitability, grade-price realization under a fixed seed, or year-boundary survival is made. Source-derived arithmetic (for example, catalog cut-window and GDD relationships) can show tightness or absence of a symbol but cannot establish that a dispatcher call succeeds.

## No modifications

No source, test, config, `lat.md/`, benchmark golden/reference artifact or other audit folder was modified. Deliverables were written only to this scenario folder.
