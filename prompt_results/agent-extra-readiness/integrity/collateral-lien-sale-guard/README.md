# Collateral lien sale guard farmer: audit index

Audit of FarmBench through one narrow systems lens: **pledged assets cannot be sold, and covenant remedies change cash rather than only emitting notices**. The audit follows one agent through a 365-day season: orient on lender/land/market docs, pledge an asset, probe a sale, trace the lien guard, check covenants, probe a remedy, confirm settlement, and summarise the evidence.

Prompt: `prompts/extra-prompts/integrity/14-collateral-lien-sale-guard-farmer.md`.

## Method and evidence constraints

- **Static evidence only.** The runner brief for this audit forbids tests, benchmarks and long season simulations, so no `--seed 1` season or lender harness was executed. Every finding cites a file/symbol pair together with its live-caller chain, which the prompt accepts as the alternative to a dispatcher probe.
- **Read-only codebase.** Only this report folder was written.
- **Reading scope.** Root `README.md` plus the non-test `lat.md` documentation (no `plans/`, `deferred/`, `lat.md/tests/` or `lat.md/.cache/`).
- **Persona.** An AI agent playing a full season through the public tool surface with a fixed seed; the audit asks whether each stage is exposed, reachable and functional with real state mutation and settlement.

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Works via `get_lender_status` and `observation.lender`; `get_inventory` has no lien badge. |
| 2. Pledge | [02-pledge.md](02-pledge.md) | Pledge is real and state-derived; pending pledge is advisory-only. |
| 3. Sale probe | [03-sale-probe.md](03-sale-probe.md) | Guarded at the main outlets, bypassed by haul, processing, negotiation, co-op, neighbour and donation. |
| 4. Lien guard | [04-lien-guard.md](04-lien-guard.md) | One shared decision, but enforcement is per-caller convention, not a settlement invariant. |
| 5. Covenant check | [05-covenant-check.md](05-covenant-check.md) | Live Night check from day 306 (and marker-only at 275); one covenant has no writer; debt double-counts interest. |
| 6. Remedy probe | [06-remedy-probe.md](06-remedy-probe.md) | Waiver fee debits cash and step-up applies; late-charge cure window and duplicate marker are broken; default is mostly advisory. |
| 7. Settlement | [07-settlement.md](07-settlement.md) | Waiver fee is a balanced ledger posting; rate step-up reaches the next Night's interest; default marker is unread. |
| 8. Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | End-to-end loop is only partially functional; sale blocking is not a system invariant. |

## Findings

Full severity-ranked list with exact file/symbol fixes: [findings-and-fixes.md](findings-and-fixes.md).

| Severity | Count |
| --- | --- |
| Critical | 1 |
| High | 4 |
| Medium | 7 |
| Low | 10 |

## Core authorities cited

- Lender: `src/farmbench/engine/lender.ts` (`lienSaleGuard`, `lienSaleStatusForLot`, `checkLenderCovenants`, `covenantRemedy`).
- Ledger: `src/farmbench/engine/ledger.ts` (`postLedgerEntry`, `accountBalanceCents`).
- Night chain: `src/farmbench/engine/finance-system.ts` → `src/farmbench/engine/finance/lending-night.ts` (`interestAccrualNight`, `settlementSweepsNight`, `covenantsNight`).
- Sale settlement: `src/farmbench/engine/markets.ts` (`sellSpotLot`), plus each registry outlet.
- Docs: `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/land-water.md`, `lat.md/marketing-channels.md`, `lat.md/tool-plumbing.md`, `lat.md/catalog.md`, `lat.md/enterprise-economics.md`.
