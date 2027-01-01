# Prompt: The activated-domain invariants farmer

Audit report for `prompts/extra-prompts/interaction/10-activated-domain-invariants-farmer.md`.
Re-derived from the current tree on 2026-12-29 with source tracing, fixed-seed (`--seed 1`)
dispatcher probes, and the committed seed-1 reference artifacts.

## Implementation verdict (2026-12-31)

**Fully enforced** — every defect identified by the audit is implemented and
verified. All eight real optional domains (`farm`, `livestock`, `apiary`,
`bees`, `machinery`, `storage`, `manure`, `aquaculture`) are activated,
validated by the 87-check invariant hub (with pond failures attributed to an
`aquaculture` verdict), given a surfaced profit lever in the bounded
observation slice (`crop`, `poultry`, `bees`, `machinery_service`,
`sell_structure`, `manure`, `pond_care`), and Night-ticked. The observation now
publishes a per-domain coverage readout (`domains`, `capabilities` including
`farm` and `bees` with `activationTool` hints, `domainCoverage` rows with
validator/lever/Night status and the latest `lastAutomationNight` stamp), so an
invisible domain is detectable from the agent status view. The silent no-rules
Night pass is stamped, and the dead `activeEnterpriseDomains` alias is removed.

The original audit findings F1–F8 are all closed; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31)
for the per-finding implementation record and verification evidence. Fresh
fixed-seed probe output is in `probes/*.seed1.after.out`; the original evidence
below is retained read-only.

## Verdict (original audit, 2026-12-29)

**Conditionally verified** — the domain-conditional loop works end-to-end through the public
tool surface: all eight real optional domains (`farm`, `livestock`, `apiary`, `bees`,
`machinery`, `storage`, `manure`, `aquaculture`) can be activated from seed 1, each appears in
`activeDomains` and in `get_observation.domains`, every one has a live validator that fails fast
on corruption, and every one receives a Night tick. Coverage is nevertheless uneven: the `manure`
domain has no profit-opportunity lever at all, the `aquaculture` lever is crowded out of the
bounded observation slice after activation, and the agent status view exposes no per-domain
coverage or last-Night effect status.

- Technical support: 4/4 prompt anchors resolve and have live callers; all eight real domains
  were activated, validated and Night-ticked in fixed-seed probes.
- Economic result: a full 365-day live dispatcher year with every optional domain active was
  not run in this environment (~10s+ per simulated day); the committed seed-1 scripted-year
  reference (`docs/reference/scripted-year-baseline.json`) is cited for year-scale context only,
  and that limitation is recorded in [verification.md](verification.md).

## Evidence summary

| Check | Result |
|---|---|
| `activeDomains` live caller chain | `hasDomain` → `dispatcher.ts:1306`; `activeDomains` → `observe.ts:6029`, `dispatcher.ts:1314` |
| Real domains activated via public tools (seed 1) | 8/8 (apiary+bees, manure, aquaculture; farm/livestock/machinery/storage start active) |
| Observation surfaces the active-domain set | yes, `get_observation.domains` matches `activeDomains` after each activation |
| `assertStateInvariants` validates each new domain | 7/7 injected corruptions fail fast in their owning domain entry |
| Validators skipped for the initial set only | no — the 85-entry hub runs every validator on every state |
| `visibleProfitOpportunities` recomputed after activation | yes — `bees` jumps to the top of the observation slice immediately |
| Manure opportunity lever | **missing** — no `PROFIT_OPPORTUNITIES` entry, no availability/relevance case |
| Aquaculture opportunity in observation slice | lever exists (`pond`) but is crowded out of the 8-slot slice post-activation |
| `runNightAutomations` on a live tick | yes — `scheduler/index.ts:2326`; execution log + `AUTOMATION_EXECUTED` notice observed |
| Per-domain Night effect | all 8 wired; 4 observed on one probe Night (livestock, apiary, manure, farm rule); others need input |
| Per-domain coverage/night status in observation | **absent** — only `domains`, a bounded opportunity slice and domain detail views exist |

## Report contents

- [verification.md](verification.md) — method, anchors, probes, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-orientation.md](01-orientation.md)
- [02-domain-activation.md](02-domain-activation.md)
- [03-invariant-coverage.md](03-invariant-coverage.md)
- [04-opportunity-coverage.md](04-opportunity-coverage.md)
- [05-automation-coverage.md](05-automation-coverage.md)
- [06-per-domain-seam-matrix.md](06-per-domain-seam-matrix.md)
- [07-invisible-domain-check.md](07-invisible-domain-check.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- `probes/` — fixed-seed scripts and captured output

## Method

- `source-verified`: every cited symbol was traced to its live callers in `src/`.
- `runtime-probed`: fixed-seed `seed = "1"` dispatcher probes in `probes/` (short horizons,
  public tool surface only; no hand-edited state except the dedicated corruption harness in
  probe 02, which mutates a clone purely to test the fail-fast gate).
- `reference-artifact`: `docs/reference/scripted-year-baseline.json` (seed 1) and
  `realism/bench/bench.json` (seed 1, 1460 ticks) for year-scale context.
