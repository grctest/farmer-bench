# 112 — Verification (no runtime re-probe)

## Hard-limit compliance

- No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers.
- Tools used: read/glob/grep/`lat_locate` only; writes only under
  `prompt_results/agent-readiness-v6/neighbour-standing-complaint-farmer/`.
- Runtime behaviour is **NOT re-probed**; dispatcher success is nowhere claimed.
- `lat_locate` returned "No sections matching query" for Community standing /
  Counterparty reputation / Emergency response playbooks — fell back to direct
  reads (permitted).

## §1 design docs read (direct reads)

- `README.md` (51 lines), `CHANGELOG.md` (48 lines) — full.
- `lat.md/community-welfare.md` (full; Community standing, Food-bank, Counterparty reputation),
  `lat.md/crop-operations.md` (full; Field spray efficacy/over-application),
  `lat.md/marketing-channels.md` (full read; Direct channels `:23-30`, Elevator `:63-69`),
  `lat.md/events-markets.md`, `lat.md/runner-scripts.md`,
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/finance-night.md`.
- §1-named files `agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md`, `navigation.md` do **not** exist directly
  under `lat.md/` (directory listing verified) — noted as a prompt/doc drift,
  not used as evidence. Other direct `lat.md/*.md` files were not all read
  line-by-line; focus sections above were read in full.

## Symbol existence + caller grep (source-verified)

| Symbol | Defined | Live callers found by grep |
|---|---|---|
| `driftComplaintRisk` | `engine/community.ts:734` | `crop-interventions.ts:375`, `field-work.ts:371`, `observe-views.ts:2315`, registry `get_drift_risk:1842` |
| `recordNeighbourComplaint` | `community.ts:616` | `crop-interventions.ts` (via `recordDriftComplaint:870`), Night `community.ts:1285,1399,1433`, bees, livestock-husbandry, registry `:1599` |
| `neighbourSaleBlock` | `community.ts:388` | registry `:572` (lot passed), `:973` (lot), `:1426` (lot) — NSC-01 not reproduced |
| `resolveDonationLot` | `community.ts:305` | registry `:1379` |
| `neighbourWithinDriftDistance` / `waterSetbackGate` / `SPRAY_DRIFT_RISK_TOLERANCE` | `community.ts:654,695,775` | exposure `:676,896`; read tool `:1863`; booking decision `:786` |
| `communityToolEntries` | `registry/community.ts:402` | assembled into `TOOL_REGISTRY` (`registry.ts:584`) |
| `computeNav` | `scoring.ts:782` | finance/observability callers (not the events registry lead in prompt 113) |

Dispatcher chain verified in source: `validateToolArgs`/`normalizeToolArgKeys`
(`runner/dispatcher.ts:1362-1363`), post-handler invariants
(`dispatcher.ts:1673-1690`), `providerVisibleTools`/`exportToolSchemas`
(`registry.ts:771,837`), `availableToolsForState` (`:745`).

## Source-derived arithmetic (no runtime)

- Drift band midpoint 0.5 → default complaint debit 6 pts; magnitude≤1.5 → ≤9 pts.
- NAV bucket 400c/pt (`scoring.ts:260`): default complaint −2,400c; respond
  cost 600c restores 6 pts → repeat loop +1,800c net per iteration (NSC-03).
- Equipment fee ceiling 5,000c/cycle at full condition (NSC-02).
- Donation NAV-neutral: priced standing subtracts donated points above 50
  (`scoring.ts:441-446`).

## Not verified / limits

- No tool was invoked; schema generation (`exportToolSchemas` output),
  dispatcher acceptance, and Night tick behaviour are source-traced only.
- Opening neighbour set for seed 7919 was not enumerated at runtime; reachability
  is established from handlers defaulting to empty-neighbour no-ops and the
  standard opening seam, not from a probed run.
- Internal-entity/unit tests were not read (audit scope + prompt §1 exclusion);
  proposed regressions are specified for whoever implements the fixes.
