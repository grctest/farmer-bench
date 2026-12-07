# Regulator stages 1-2: identity/catalog and discovery/interaction

## Stage 1 - Identity and catalog

The regulator is not a neighbour or landlord catalog row; it is a first-class reputation counterparty key. That satisfies the prompt's "catalog id **or** reputation key" requirement.

| Item | Evidence | Class |
| --- | --- | --- |
| `COUNTERPARTY.regulator = 'regulator'` | `src/farmbench/engine/reputation.ts:37` | source-verified |
| Pre-seeded at opening via `Object.values(COUNTERPARTY)` | `src/farmbench/engine/scenario.ts:806` | source-verified |
| Neutral record `DEFAULT_REPUTATION_SCORE = 50` | `src/farmbench/engine/reputation.ts:71` | source-verified |
| Persisted in `state.reputation.counterparties` | `src/farmbench/engine/state/community-state.ts:46` | source-verified |
| Invariant validates score 0..100 and record shape | `src/farmbench/engine/state/invariants-community.ts:206` | source-verified |
| No `regulator` row in `neighbours.json`/`landlords.json` (by design; counterparty key) | catalog data grep | source-verified |

Verdict: **fully functional**. State is persisted, not a hard-coded display name.

## Stage 2 - Discovery and interaction

| Item | Evidence | Class |
| --- | --- | --- |
| Discovery/read tool `get_reputation` (phase `*`, exposes `regulator` in description and per-id record) | `src/farmbench/tools/registry/community.ts:406` | source-verified |
| Interaction: `file_report` compliance filings (phase `M/A/E`) | `src/farmbench/tools/registry/compliance.ts:465` | source-verified |
| Interaction: seeded inspection lottery prices uninspected violations | `src/farmbench/engine/finance/compliance-night.ts:18` | source-verified |
| `negotiation.ts` classifies counterparty ids; regulator is not a negotiation buyer | `src/farmbench/engine/negotiation.ts:50` | source-verified |

The agent discovers the regulator through `get_reputation?counterparty_id=regulator` and interacts by filing reports / suffering inspections. There is no dedicated `regulator` action tool; interaction is mediated by the compliance domain, which is the documented model (`lat.md/community-welfare.md:45`, `lat.md/compliance-trade.md`).

Verdict: **fully functional** (discovery is a public read tool; interaction is a public filing tool plus the Night inspection path).
