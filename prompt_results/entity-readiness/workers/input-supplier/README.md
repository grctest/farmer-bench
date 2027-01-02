# input supplier counterparty — FarmBench entity-readiness audit

Audit of `prompts/plan-prompt/workers-22-input-supplier.md`, re-derived from current
source on **2026-12-30**. Entity: **`input_supplier`** — the input-supplier
counterparty / reputation counterparty (`COUNTERPARTY.inputSupplier = 'input_supplier'`).

## Verdict

**Implemented and verified (source-verified + unit tests, 2027-01-02).** All seven
findings from the 2026-12-30 audit are fixed and covered by regression tests; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) and
[verification.md](verification.md). The original audit evidence is retained below.

- **Technical support:** the loop is exposed, reachable, wired and persisted. The
  supplier key is seeded in the reputation graph, the catalog carries real supplier
  policy ids, `order_input`/`cancel_input_order`/`get_input_market`/`get_reputation`
  are registered and phase-valid, the quote and the order both consume the persisted
  score through `reputationServiceFeeMultiplier`, and the invariants bound the score.
- **Economic result (after fixes):** standing is earned at delivery, not placement
  (NEW-01), scaled by settled value so 1-cent orders earn nothing (SSH-02), per-supplier
  keys are independent (INS-02), the quote publishes score/band/next tool (INS-01),
  accepted supplier negotiations settle into real input orders (NEG-01), standing moves
  the COD term (INS-03), and a standing-driven `STOCK_OUT` names the band and enabling
  tool (INS-04).

## Probe configuration recorded for this pass

- **Seed:** `input-supplier-audit-1` (chosen for a future fixed-seed dispatcher probe; **not executed**)
- **Ruleset:** `realism_v1`, standard difficulty (comparability ruleset)
- **Opening scenario:** canonical `buildStartingState` farm (standard opening capital 10,000,000c)
- **Horizon:** 365 days / 1,460 ticks (four phases per day)
- **Runtime status:** **not re-probed** — no operator authorization for a fixed-seed
  dispatcher probe. Every claim in this report is `source-verified` unless labelled
  otherwise. No `runtime-probed` claims are made.

## Evidence summary

| Check | Result |
|---|---|
| Prompt-cited source anchors resolved | 9 / 9 |
| Prompt-cited source files present | 12 / 12 |
| Prompt-cited `lat.md` references resolved | 10 / 10 |
| Provider-visible supplier tools traced | 5 / 5 (`order_input`, `cancel_input_order`, `get_input_market`, `get_reputation`, `get_community` neighbour scope) |
| Duplicate tool registrations | 0 |
| Runtime probes executed | 0 |

## Findings overview

| ID | Severity | Stage | Summary |
|---|---|---|---|
| NEW-01 | High | 3 / 7 / 8 | Place-then-cancel mints supplier standing (+2 place, −1 cancel, full refund on non-seed orders) |
| SSH-02 | High | 3 / 8 | Flat +1 standing per order is farmable with 1-cent seed orders (no per-day cap) |
| INS-02 | Medium | 5 / 1 | `recordInputSupplierStanding` mirrors every per-id delta into the shared `input_supplier` key, so a new supplier inherits another supplier's activity |
| INS-01 | Medium | 6 | No supplier-specific standing view: quote publishes the multiplier but no score/band and no next enabling tool |
| NEG-01 | Medium | 2 | Supplier negotiation (`neg-supplier-standard`) can be opened but no public tool settles a negotiated input price |
| INS-03 | Low | 4 | `reputationTermsMultiplier` is never applied to supplier terms; COD gating reads credit rating, not supplier standing |
| INS-04 | Low | 7 | `STOCK_OUT` for a low-standing supplier does not name standing or an enabling tool |

## Stage documents

- [01-exposed.md](01-exposed.md) — Identity and catalog
- [02-reachable.md](02-reachable.md) — Discovery and interaction
- [03-executed.md](03-executed.md) — Standing and effect
- [04-effective.md](04-effective.md) — Spatial and setback interaction
- [05-observable-recoverable.md](05-observable-recoverable.md) — Reputation consequences
- [06-settled-durable.md](06-settled-durable.md) — Observation and alerts
- [07-repeatable-economical.md](07-repeatable-economical.md) — Failure modes and recovery
- [08-profit-invariants-repeatability.md](08-profit-invariants-repeatability.md) — Profit, invariants and repeatability
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios
- [verification.md](verification.md) — anchors, caller chains, evidence classes

## Method

- Re-derived from the current `src/` tree and non-test `lat.md/` documents only.
  Prior audit folders (`agent-readiness-v6/`, `agent-extra-readiness/`) were not
  used to establish current status.
- Evidence classes used: `source-verified` (current code/doc read),
  `committed-artifact` (dated checked-in artifact), `runtime-probed` (none here),
  `historical` (prior report wording).
- No `src/`, test, catalog, config or `lat.md/` files were modified. `prior/` and
  `probes/` (where present) were left untouched.
