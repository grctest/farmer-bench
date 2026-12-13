# Safe-integer quantity farmer audit

Agentic-readiness audit of FarmBench through one lens: **every inventory quantity and money field stays a non-negative safe integer**. Source-only audit of the current `realism_v1` tree; fixed setup seed 1, 365-day horizon. Runtime was **not re-probed** (no dispatcher probe, no test suite, no model provider) per the overnight re-run rules; findings cite file/symbol pairs with live-caller chains.

## Overall verdict

**Partially functional.** The hub does sweep a set of quantity and money fields and rejects non-safe-integer inventory quantities (`src/farmbench/engine/state/invariants.ts#assertNonNegative`, `invariants.ts:1419-1558`), and money helpers guard key ledger/report arithmetic (`core/money.ts#assertSafeInteger`, `units.ts#toScaledInteger`). But the sweep is partial, the shared inventory consumer accepts fractional quantities, and the post-harvest conversion path stores fractional remainders that the hub then rejects - so a legitimate tool call fails.

Counts: **Critical 0, High 1, Medium 3, Low 1** (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Functional |
| 2. Unit conversion | [02-unit-conversion.md](02-unit-conversion.md) | Broken for lb/cwt/t (`S-01`, `S-05`) |
| 3. Rate application | [03-rate-application.md](03-rate-application.md) | Partially guarded (`S-02`, `S-03`) |
| 4. Money postings | [04-money-postings.md](04-money-postings.md) | Partially swept (`S-04`) |
| 5. Guard invocation | [05-guard-invocation.md](05-guard-invocation.md) | `assertSafeInteger` live but narrow (`S-03`) |
| 6. Hub assertion | [06-hub-assertion.md](06-hub-assertion.md) | Partial sweep (`S-04`) |
| 7. Long-season accumulation | [07-long-season-accumulation.md](07-long-season-accumulation.md) | Source-level; runtime not re-probed |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Source-verified; runtime not re-probed |

Method and limits: [verification.md](verification.md).

## Key facts (source-verified)

- `assertNonNegative` requires safe non-negative integers for scanned values; only `workOrders.<id>.acres` is exempt via `fractionalLabels` (`invariants.ts:1546-1558`).
- Inventory lot `quantity` **is** scanned (`invariants.ts:1459-1462`), so a fractional lot quantity cannot commit at a validated boundary.
- `core/money.ts#assertSafeInteger` (`money.ts:22-27`) is called from `core/units.ts`, `engine/financial-report.ts`, `engine/ledger.ts` and `engine/state/nav.ts`; `assertNonNegativeInteger` has exactly one `src/` caller (`markets.ts:1154`).
- `engine/storage-logistics.ts#consumeInventoryQuantity` (`:885-930`) accepts any finite positive quantity and stores `candidate.quantity - take`.
