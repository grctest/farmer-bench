# Stage 7 - Profit allocation

Persona: mixed flower + oilseed sunflower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| One ledger for both enterprises | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry` | Balanced postings only |
| Per-crop flower margin view | source-verified | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` | Labour/cooler/packing/cull with provenance |
| NAV is a ledger projection | source-verified | `src/farmbench/engine/state/nav.ts#detailedNavSync`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | Balance sheet based |
| Receivables and contracts | source-verified | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` | Due collections settle |
| Inventory values each lot | source-verified | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | Quote is the payable authority |
| Separate flower NAV line | source-verified (absence) | `src/farmbench/engine/state/nav.ts` has no flower-specific bucket | MX-07 confirmed (F95-01) |
| Economic contribution per enterprise | not established | - | Requires a fixed-seed dispatcher run |

## Trace

- Public tool/action + schema: `get_nav_breakdown`, finance reports, enterprise status reads.
- Registration/availability: observe/finance reads.
- Handler: NAV and report projections.
- Engine mutation: none on read; Night posts settlement.
- Scheduler/Night: finance composer.
- Persisted state/invariants: ledger, inventory, contracts.
- Observation/alert: observation cash flow and payable wall.
- Ledger/NAV: scored NAV.
- Repeatability: second cycle across year boundary.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes. Economical: **not verified**.

Stage verdict: partially functional for allocation (source-verified): both enterprises reach one ledger and NAV, but there is no separate flower NAV line to attribute contribution.
