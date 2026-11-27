# Verification — The seed-production farmer (seed SKUs as the product)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Evidence labels actually used

- **source-verified** — symbol read and traced in the current working tree during this audit.
- **committed-artifact** — dated repository artifact read (`README.md:3` reference-year figures, `CHANGELOG.md:7` flower-enterprise entry).
- **historical** — prior `agent-readiness-v6` report used only as a lead, never as current status.
- **runtime-probed** — **none**. No dispatcher probe, CLI run, `bun test`, check chain or model provider was run.

## Claim verification

| Claim | Label | Basis |
|---|---|---|
| Seed SKU and purity gates live | source-verified | `isApprovedSeedSku` (`engine/specialty-contracts.ts:550-569`), `seedSkuGateMet` (`:592-600`), `IP_ISOLATION_REQUIRED_M` (`:268`), `REFUGE_REQUIRED_PCT` (`:375`), `SAVED_TRAIT_SEED_FINE_CENTS` (`:345`), `plantingBlocked` (`:348`) and `stewardshipAudit`/`postStewardshipFine` (`:360,605`) are all live. Callers: `engine/input-market.ts:1119` approves seed SKUs at order time; `tools/registry-work-order-activation.ts:640,676` enforces planting blocks and fines; `tools/registry/inputs.ts:496` registers the `relicense_seed` tool whose handler (`:520-560`) requires a persisted seed receipt, posts the fine once and calls `relicenseSeedLot` (`engine/input-market.ts:465`). |
| Saved-seed fine posted once in source | source-verified | specialty-contracts.ts:345,605 |
| relicense_seed registered | source-verified | tools/registry/inputs.ts:496 |
| Caller flag trust gap | source-verified | registry-work-order-activation.ts:640 |
| Fine idempotency across seams | absent | postStewardshipFine has no per-lot key |
| Second seed year / 365-day profit | not runtime-probed | no dispatcher run |

## Stage coverage

1. Identity and isolation — stage document with evidence matrix written.
2. Purity gates — stage document with evidence matrix written.
3. Saved seed — stage document with evidence matrix written.
4. Relicensing — stage document with evidence matrix written.
5. Profit and recurrence — stage document with evidence matrix written.

## Not proven by this audit

No claim of runtime success, dispatcher path completion, 365-day terminal state, persona profitability, grade-price realization under a fixed seed, or year-boundary survival is made. Source-derived arithmetic (for example, catalog cut-window and GDD relationships) can show tightness or absence of a symbol but cannot establish that a dispatcher call succeeds.

## No modifications

No source, test, config, `lat.md/`, benchmark golden/reference artifact or other audit folder was modified. Deliverables were written only to this scenario folder.
