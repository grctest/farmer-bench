# At-most-once settlement farmer audit

Agentic-readiness audit of FarmBench through one lens: **ecosystem credits cannot be paid twice by the explicit settlement tool and the Night auto-settlement path**. Source-only audit of the current `realism_v1` tree; fixed setup seed 1, 365-day horizon. Runtime was **not re-probed** (no dispatcher probe, no test suite, no model provider) per the overnight re-run rules; findings cite file/symbol pairs with live-caller chains.

## Overall verdict

**Functional for the lens.** Every path that can pay an ecosystem credit checks the same persisted completion marker before posting, and scoring excludes settled records from the NAV bucket. No double-credit was found in source. Three Low-severity consistency gaps remain around how the marker is shaped, how a settled record is displayed, and how the two Night passes price and name the same settlement.

Counts: **Critical 0, High 0, Medium 0, Low 3** (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Functional |
| 2. Explicit settlement | [02-explicit-settlement.md](02-explicit-settlement.md) | Functional (`E-01`) |
| 3. Night auto-settlement | [03-night-auto-settlement.md](03-night-auto-settlement.md) | Functional (`E-03`) |
| 4. Record-completion guard | [04-record-completion-guard.md](04-record-completion-guard.md) | Functional |
| 5. Dual-path probe | [05-dual-path-probe.md](05-dual-path-probe.md) | Source-only; no double pay |
| 6. Related controls | [06-related-controls.md](06-related-controls.md) | Functional comparators |
| 7. Ledger reconciliation | [07-ledger-reconciliation.md](07-ledger-reconciliation.md) | Functional (`E-02`) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Source-verified; runtime not re-probed |

Method and limits: [verification.md](verification.md).

## Key call graph (source-verified)

- Explicit tool: `settle_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts:2131-2210`, registered at `:2913`), guard at `:2151`, marker written at `:2189`.
- Night path A: `advanceFinancialLifecycles` (`src/farmbench/engine/financial-lifecycle.ts:245-300`), reached from `finance/lifecycle-night.ts:39` in the Night composer.
- Night path B: `expireEcosystemRecordsForState` (`src/farmbench/engine/ecosystem-markets.ts:667-745`), reached from `compliance.ts:319`.
- Marker readers: `ecosystemCreditsSettled` (`ecosystem-markets.ts:360-367`), `scoring.ts:311`, `advanced-systems.ts:2151`.
