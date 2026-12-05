# Food-safety and traceability farmer audit

Source-only audit of FarmBench agentic readiness for a saleability guardian: clean
product, correct withdrawal periods, and complete lot lineage so no sale is blocked.
This folder is the v6 result set for `prompts/scenario-prompts/37-food-safety-traceability-farmer.md`.

## Verdict

- **Overall: Partially functional**
- **Technical support:** partial. The treatment, sale-gate, residue, traceability,
  evidence and settlement seams exist and have live callers, but several gates are
  not outlet-parity and one identity seam can collide.
- **Economic viability:** not established. No fixed-seed 365-day run was executed in
  this audit, so no persona profitability claim is made.

## Evidence basis

- Method: source-first trace from `TOOL_REGISTRY` through schema export, availability,
  validation, dispatch, handler, engine, Night/scheduler, observation, ledger/NAV and
  invariants. No tests, lint, full check chain, script, or model provider was run.
- Runtime was **not re-probed**. Seed/ruleset/opening scenario/horizon: a 365-day
  horizon is the persona target; no concrete seed or opening scenario was executed.
  `--seed 1` is only the prompt's example. Any future probe must record seed, ruleset,
  opening scenario and horizon.
- Evidence classes used: **source-verified** (read from current source),
  **historical** (prior finding IDs quoted from the prompt or lat.md), and
  **not re-probed** (runtime behavior). No committed artifacts were used as proof.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
  `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` named by prompt §1
  do not exist under `lat.md/`; archived copies live in `latest_plans/archive/`.
  Current design context was read from the existing `lat.md/*.md` files instead.

## Stage documents

| Stage | Document | Gate verdict summary |
| --- | --- | --- |
| 1 Orientation | [01-orientation.md](01-orientation.md) | Exposed/reachable pass; observable partial (species-wide withdrawal display) |
| 2 Treatment discipline | [02-treatment-discipline.md](02-treatment-discipline.md) | Executed pass; durable identity partial (same-tick treatment id collision) |
| 3 Residue testing | [03-residue-testing.md](03-residue-testing.md) | Seeded, lot-stable test exists; retry is not fully non-destructive |
| 4 Traceability | [04-traceability.md](04-traceability.md) | Lineage retained through processing; source-herd propagation partial |
| 5 Sale gates | [05-sale-gates.md](05-sale-gates.md) | Cash outlet parity good; donation/neighbour raw-product withdrawal not enforced |
| 6 Evidence | [06-evidence.md](06-evidence.md) | Verification evidence is bound; chain-audit evidence can be self-attested |
| 7 Profit | [07-profit.md](07-profit.md) | Settlement seams exist; persona economics not established |

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact
  file/symbol fixes and positive/negative regression proposals.
- [verification.md](verification.md) - symbol existence checks, prior-finding status,
  and what this audit can and cannot establish.
