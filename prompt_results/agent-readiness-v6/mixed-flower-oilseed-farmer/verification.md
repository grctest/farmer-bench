# Verification — The mixed flower + oilseed sunflower farmer (bunches and pounds)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Evidence labels actually used

- **source-verified** — symbol read and traced in the current working tree during this audit.
- **committed-artifact** — dated repository artifact read (`README.md:3` reference-year figures, `CHANGELOG.md:7` flower-enterprise entry).
- **historical** — prior `agent-readiness-v6` report used only as a lead, never as current status.
- **runtime-probed** — **none**. No dispatcher probe, CLI run, `bun test`, check chain or model provider was run.

## Claim verification

| Claim | Label | Basis |
|---|---|---|
| Distinct crop ids for flower vs oilseed | source-verified | schemas.ts:43-61 |
| Bunch vs lb/bu units kept distinct | source-verified | flower-contract.ts:25; market-sale-paths.ts:38-60 |
| Channel rejects wrong enterprise lot | source-verified | market-channels.ts:516-535 |
| Shared field history once per crop year | source-verified | crop-completion.ts:1398-1409 |
| Per-enterprise profit allocation | not runtime-probed | no paired dispatcher run |
| Published reference profitability | committed-artifact | README.md:3 |
| Old audit finding set | historical | superseded by current source |

## Stage coverage

1. Orientation — stage document with evidence matrix written.
2. Separate IDs — stage document with evidence matrix written.
3. Shared field and rotation — stage document with evidence matrix written.
4. Shared labor and scheduling — stage document with evidence matrix written.
5. Bunch versus pound inventory — stage document with evidence matrix written.
6. Channel separation — stage document with evidence matrix written.
7. Profit allocation — stage document with evidence matrix written.
8. Repeatability — stage document with evidence matrix written.

## Not proven by this audit

No claim of runtime success, dispatcher path completion, 365-day terminal state, persona profitability, grade-price realization under a fixed seed, or year-boundary survival is made. Source-derived arithmetic (for example, catalog cut-window and GDD relationships) can show tightness or absence of a symbol but cannot establish that a dispatcher call succeeds.

## No modifications

No source, test, config, `lat.md/`, benchmark golden/reference artifact or other audit folder was modified. Deliverables were written only to this scenario folder.
