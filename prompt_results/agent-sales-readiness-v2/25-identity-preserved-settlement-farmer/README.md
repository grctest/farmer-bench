# Identity-preserved settlement - agent-readiness audit (re-run)

Lens: **conforming IP lots earn a capped premium, failed lots a discount, and identity gates must
fail closed.** Persona: an AI agent playing one fixed-seed 365-day season through the public tool
surface (no live model provider). This re-run overwrites the previous audit in this folder.

**Verdict: NOT READY.** The cash path is real - `settle_specialty_contract` prices from engine
state, applies a capped IP premium, consumes the lot and posts a balanced `cash`/`crop_sales`
entry - but the identity contract the premium is supposed to pay for is not enforced. A seed-1
session paid a specialty premium on a corn lot with **no signed contract** and **no cleanout
evidence** (`probes/probe-no-contract.ts`, `probes/probe-specialty-loop.ts`), several programmes
have **vacuous gates** (`specialtyIdentityGates('ethanol_processor', {})` returns `allMet: true`),
the **refuge gate is waived** unless the agent volunteers evidence, the documented **failed-lot
discount is not applied** on the settlement path, and `buildObservation` publishes **no contract
terms, identity-gate state or sample status**. The florist programme's `variety_record` gate has no
writer, so that recurring contract cannot be settled at all.

Evidence basis: `source-verified` = read in this checkout; `seed-1 probe` = a fixed-seed dispatcher
session with no season executed; `pure probe` = fixed-input call of an exported engine helper. The
runnable probes live in `probes/`: `probe-specialty-loop.ts` (sign, sample, settle, lever and
observation checks), `probe-no-contract.ts` (premium with no contract) and `probe-pure-gates.ts`
(gate and settlement arithmetic). A full 365-day run was not executed under the operator's compute
constraint; no test suite was run.

## Stage documents

| # | Stage | Document | Verdict | Headline |
|---|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | PARTIAL | Only a 60-day-horizon delivery deadline; no terms, gates or sample status |
| 2 | Contract and tools | [02-contract-and-tools.md](02-contract-and-tools.md) | PARTIAL | Six tools registered and reachable; no status, list or cancel surface |
| 3 | Identity gates | [03-identity-gates.md](03-identity-gates.md) | FAIL | Refuge waived, audit self-satisfied, isolation caller-asserted, two programmes vacuous |
| 4 | Premium | [04-premium.md](04-premium.md) | PARTIAL | Premium is capped and paid in cash, but not bound to contract, crop or unit |
| 5 | Failed lot | [05-failed-lot.md](05-failed-lot.md) | PARTIAL | Gate failure rejects with zero; the published 40 c/bu discount is not applied |
| 6 | Gate independence | [06-gate-independence.md](06-gate-independence.md) | FAIL | Boolean gates block, but refuge/audit cannot be failed and vacuous gates pass |
| 7 | Settlement path | [07-settlement-path.md](07-settlement-path.md) | PARTIAL | Real ledger posting and lot consumption; no delivery, shortfall or standing enforcement without `contractId` |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | FAIL | Cash reaches NAV, but no IP evidence is observable and seed-lot dependency can dead-end a conforming year |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked register.

## What works (source-verified)

- The six specialty tools are in `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts` spreads
  `specialtyMarketToolEntries`) and all six are available in a seed-1 morning session.
- `sign_specialty_contract` persists a bounded, invariant-validated contract seam
  (`extendedSystems.signedSpecialtyContracts`) and a delivery scheduled item.
- `settle_specialty_contract` prices from engine market state, ignores caller price marks
  (`ignoredArgs`), consumes the sold quantity, and posts a balanced `cash`/`crop_sales` entry
  through `postSpecialtySettlement`.
- The one live premium caller caps at `MAX_IP_PREMIUM_CENTS_PER_BU` (500), and malting settlement
  refuses a claim without a persisted protein/moisture/germination spec.

## What is broken or missing (highlights)

1. **Premium without a contract or identity evidence.** `usesPersistedGates` accepts lot/field
   identity alone; `contractId`-only checks (documents, shortfall) are skipped otherwise.
2. **Programme crop and unit scope are not enforced** outside flower lots, and every non-florist
   programme reports `settlementUnit: 'bu'`.
3. **Vacuous gates.** `ethanol_processor` and `fresh_pumpkin` pass `allMet` with an empty record.
4. **Refuge fails open.** No programme terms carry a refuge document, so the refuge obligation can
   never be created by a contract; absence is a waiver.
5. **Seed-lot evidence is consumable.** Approved SKU, purity, refuge and audit evidence are read
   from a seed inventory lot that the scheduler deletes once fully planted.
6. **No observation surface.** Signed contracts, filed documents and gate state are invisible;
   the `sell_specialty_ip` opportunity reads a legacy seam that is never written.
