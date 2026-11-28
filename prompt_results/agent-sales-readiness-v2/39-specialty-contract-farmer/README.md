# The specialty contract farmer — agentic readiness audit (v2, re-run)

Audited under one narrow lens: programmes require filed documents and identity gates; caller marks must be ignored. The agent files documents, clears identity/cleanout gates, settles into a programme and reconciles premium to cash; missing documents and forged identity marks are expected to be rejected. Generic grain sale and grain grading are out of scope except where they change a specialty sale.

## Grounding and evidence labels

- Non-test `lat.md/*.md` only (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md`; focus on `lat.md/compliance-trade.md#Specialty contracts and identity preservation`, `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/catalog-domains.md`.
- **source-verified** = definition + live-caller chain opened in current `src/`; **runtime-probed** = observed `--seed 1` `farmbench play` result (bun 1.4.5); **committed-artifact** = `scripted-year-baseline.json` / `scripted.ts`. No live model provider; no files outside this folder modified.

## Verdict

**Partially ready.** Programme terms, identity gates, document checks and IP settlement are live and caller marks are rebuilt from state. Four gaps remain: the doc-named `cleanoutComplete` helper is dead, stamped IP lots are invisible in observation, no committed scenario drives a specialty sale, and three specialty tools lack provider schema entries.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Terms and gate state readable; stamped lots dropped from opportunities. |
| 2. Terms | [stage-2-terms.md](stage-2-terms.md) | `SPECIALTY_PROGRAMME_TERMS` is the live catalog authority. |
| 3. Identity gates | [stage-3-identity-gates.md](stage-3-identity-gates.md) | Gates really block; cleanout gate uses a different helper than docs name. |
| 4. Caller marks | [stage-4-caller-marks.md](stage-4-caller-marks.md) | Identity rebuilt from state; caller flags ignored. |
| 5. Settlement | [stage-5-settlement.md](stage-5-settlement.md) | IP premium posted through a live caller. |
| 6. Tools | [stage-6-tools.md](stage-6-tools.md) | Tools registered; some provider schemas thin. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | Gate codes source-verified, partial seed-1 probe. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No committed specialty settlement scenario. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 4 open + 2 resolved. |

## Cross-cutting facts (source-verified)

- Terms authority: `SPECIALTY_PROGRAMME_TERMS` (`engine/specialty-contracts.ts:638`) with live callers in `market-system.ts:1154`, `input-market.ts:1107`, `markets-specialty.ts:179,814`, `observability.ts:1618` and several helpers in `specialty-contracts.ts`.
- Gate chain: `deriveIdentityRecord` (`markets-specialty.ts:286`) → `specialtyIdentityGates` (`specialty-contracts.ts:1128`) → `specialtyIdentityFailures` / rejection codes.
- Settlement chain: `identityPreservedSettlementCents` (`specialty-contracts.ts:323`) → `markets-specialty.ts:1380` → ledger/state.
- Registry: `specialtyMarketToolEntries` (`markets-specialty.ts:396`) spread at `tools/registry.ts:77,163`.
