# The identity-preserved-settlement farmer — sales-readiness audit

Audit of `prompts/sales-prompts/25-identity-preserved-settlement-farmer.md` against the
current tree, re-derived 2026-12-29 with source verification and fixed-seed (`--seed 1`)
dispatcher probes.

## Verdict

**Broken in the headline path — the IP premium is real cash but unreachable for the
identity-preserved programmes, and the settlement pays it without a signed contract.**

- **What works.**
  - All six specialty tools are exposed and reachable in Morning/Afternoon/Evening:
    `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation`,
    `get_specialty_terms`, `settle_specialty_contract` (`specialtyMarketToolEntries`).
  - `specialtyIdentityGates` is a real AND gate; flipping each of isolation, cleanout,
    off-type, refuge, stewardship and approved-SKU independently clears `allMet`, and
    `settle_specialty_contract` returns `IDENTITY_GATES_FAILED` with 0 cash before any
    inventory or ledger change.
  - The IP premium is real cash: a harvested corn lot on the non-identity
    `ethanol_processor` programme settled at 411c/bu (386 engine market + 25 premium) →
    `payableCents: 41100`, `cashDelta: 41100` for 100 bu.
  - Caller prices are rejected: `priceCentsPerUnit: 99999` is echoed in `ignoredArgs` and
    settlement uses the engine quote; undeclared identity overrides are rejected by the schema.
  - `MAX_IP_PREMIUM_CENTS_PER_BU` (500c) is enforced at the settlement tool, and
    `FAILED_LOT_DISCOUNT_CENTS_PER_BU` (40c) is applied on the canola feed-diversion outlet.
- **Broken / missing.**
  1. **BLOCKER — the seed chain is unreachable for a harvested lot.**
     `seedChainForLot` cannot link the harvested lot (`L-F-001-Z-01-corn-Y0`) back to the
     planting work order or the seed lot, so `approvedSku`, `offType` and `variety` gates
     always fail. A conforming ip_corn/ip_soybean lot cannot exist:
     `IDENTITY_GATES_FAILED`. ([03-identity-gates.md](03-identity-gates.md), F1)
  2. **HIGH — the premium is paid with no signed contract.** Settling with no `contractId`
     skips the document, already-settled and delivery-window checks and still pays the
     premium (probe `NOCONTRACT`: `OK`, cash +41,100c, `contracts: null`).
     ([02-contract-and-tools.md](02-contract-and-tools.md), F2)
  3. **HIGH — `buildObservation` never shows specialty identity, gates or sample status.**
     The observation filter reads `lot.programmeId`, but `sample_lot` writes
     `lot.specialtyIdentity.programmeId`; the credentials slice is therefore absent and the
     `specialty_sale` / `sell_specialty_ip` profit levers never appear.
     ([01-orientation.md](01-orientation.md), F3)
  4. **MEDIUM — cleanout accounting ignores the planting/harvest machines.** Completed work
     orders null `machineId`, and paid `clean_implement` writes a seam the gate never reads;
     the gate degenerates to "one prepped bin". ([03-identity-gates.md](03-identity-gates.md), F4)
  5. **MEDIUM — the failed-lot discount is dead except for the canola feed diversion.**
     Failed gates reject (0c) rather than discount for every other programme.
     ([05-failed-lot.md](05-failed-lot.md), F5)
  6. **MEDIUM — contract mechanics are partly decorative**: caller-chosen `deliveryDay`, a
     sign response that echoes the programme default instead of the committed day,
     `committedQuantity` shortfall only for the florist programme, and no buyer-standing move.
     ([02-contract-and-tools.md](02-contract-and-tools.md), F6)

## Evidence summary

| Check | Result |
|---|---|
| Tools exposed through dispatcher | 6/6 (`specialtyMarketToolEntries`), M/A/E reachable |
| Gate independence (single-gate flips) | 6/6 flip `allMet` to false |
| Conforming ip_corn lot reachable | **No** (`IDENTITY_GATES_FAILED`) |
| Cash premium lands (ethanol_processor) | **Yes** — 100 bu → 41,100c, cash +41,100c |
| Premium without signed contract | **Yes** (bypass) |
| Cap `MAX_IP_PREMIUM_CENTS_PER_BU` honoured at settlement | Yes in tool; helper uncapped |
| Failed-lot discount applied | canola feed diversion only |
| Observation shows identity/gates | **No** |
| 365-day seed-1 season | planted + harvest queued; harvest order stalled on the natural work window, no specialty settlement reached — see [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

## Report contents

- [01-orientation.md](01-orientation.md) — what `buildObservation` shows before a sale
- [02-contract-and-tools.md](02-contract-and-tools.md) — contract and tool exposure
- [03-identity-gates.md](03-identity-gates.md) — the four identity gates and their state
- [04-premium.md](04-premium.md) — `ipPremiumCents`, cap and real cash
- [05-failed-lot.md](05-failed-lot.md) — `FAILED_LOT_DISCOUNT_CENTS_PER_BU` and failed lots
- [06-gate-independence.md](06-gate-independence.md) — one gate failing at a time
- [07-settlement-path.md](07-settlement-path.md) — the settlement handler and ledger
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — the 365-day season probe
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — anchors, probes and commands

Probe scripts: [`run/probe-identity-preserved.ts`](run/probe-identity-preserved.ts),
[`run/probe-season.ts`](run/probe-season.ts), [`run/probe-diversion.ts`](run/probe-diversion.ts),
[`run/probe-bin-cleanout.ts`](run/probe-bin-cleanout.ts),
[`run/probe-contract-gate.ts`](run/probe-contract-gate.ts).
Raw runs: [`run/probe-identity-preserved.output.jsonl`](run/probe-identity-preserved.output.jsonl),
[`run/probe-season.json`](run/probe-season.json). The original `probes/` folder was left untouched.

## Method and evidence classes

- `source-verified`: every file/symbol cited was read in the current tree and its live
  caller chain traced.
- `runtime-probed`: seed-1 fixed-seed dispatcher probes (`invokeTool`) on unchanged engine
  code. Documented preconditions (seed lot injection, clock placement, harvesting at
  maturity) are recorded in the probe headers.
