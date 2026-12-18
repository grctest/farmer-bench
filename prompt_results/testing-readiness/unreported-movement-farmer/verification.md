# Verification log — unreported-movement farmer

## What was run

All runtime probes ran through the human play loop with `--seed 1`; no test suite, coverage,
benchmark script or live model provider was used.

```
bun src/farmbench/cli.ts play --seed 1 --script /tmp/opencode/movement-probe3.txt
bun src/farmbench/cli.ts play --seed 1 --script /tmp/opencode/hpai-probe2.txt
bun src/farmbench/cli.ts play --seed 1 --script /tmp/opencode/hpai-vet-probe2.txt
bun src/farmbench/cli.ts play --seed 1 --script /tmp/opencode/movement-probe2.txt
bun src/farmbench/cli.ts play --seed 1 --script /tmp/opencode/hpai-evidence-probe.txt
```

Scratch scripts live under `/tmp/opencode/` (outside the repository); nothing in the repo was
modified except the assigned report folder.

## Runtime observations (seed 1, layer flock H-001, 60 head)

| Probe | Observed |
|---|---|
| `quarantine_herd days=14` then `manage_livestock action=movement head=1` | quarantine `quarantineUntilDay: 15`; movement `OK`, `MOV-0-1-H-001-1` |
| movement with 4 caller clear flags | `VALIDATION_ERROR` x4 `must NOT have additional properties` |
| `report_disease respiratory` | `OK`, standstill 30d, `movementBlocked: true` |
| movement under respiratory standstill | `STANDSTILL_BLOCK` |
| `unreported:true` under respiratory standstill | `STANDSTILL_BLOCK` (escape is HPAI-only) |
| `report_disease high_path_ai` after the respiratory order | `OK`, standstill 30d, `controlZoneMiles: 6.2` |
| `unreported:true` under HPAI standstill | `OK`, certificate `MOV-0-1-H-001-1`, `evasion:true`, fine 25,000c posted |
| `standstill_status` after evasion | `active:true`, HPAI, 30d, zone 6.2 |
| live sale after evasion | `QUARANTINE_BLOCK` |
| `depopulate all=true` after evasion | 60 head removed, 48,000c value, `indemnityCents: 0`, `indemnityForfeited: true` |
| `issue_vet_script` + `call_vet` under HPAI | script 8,000c, visit 7,992c, `clearedDisease: high_path_ai` |
| `standstill_status` after vet | `active:false`, `pathogen:null` |
| live sale after vet | `OK`, 1 head, 118c net |
| movement then `get_chain_audit` | `records: []` (movement audit row was dropped) |

## What was read

- Root `README.md`.
- Non-test `lat.md` docs read in full: `compliance-trade.md`, `livestock-systems.md`,
  `livestock.md`, `environmental-systems.md`, `enterprise-economics.md`, `tool-catalog.md`,
  `tool-domains.md`, `scoring.md`, `invariants.md`, `state-model.md`, `simulation.md`,
  `finance-night.md`.
- Targeted source reads: `livestock-movements.ts`, `livestock-reportable.ts`,
  `livestock-health.ts`, `livestock-sale-gate.ts`, `livestock-disease.ts`,
  `registry-livestock-followups.ts` (movement/report/depopulate handlers), `chain-audit.ts`,
  `lifecycle-chains.ts`, `call-vet.ts`, `invariants-livestock.ts`, `invariants-extra.ts`,
  `herd-state.ts`, `power-system.ts`, `run-config.ts`, plus the sale-gate call sites in
  `registry-livestock-sales.ts`, `markets.ts`, `animal-care.ts` and `registry-livestock-depth.ts`.

## What was not re-probed

- The full 30-day standstill expiry across 30 Night ticks (the vet-clear path was probed
  instead; the decrement is source-verified in `advanceHerdDisease`).
- ASF/PRRS standstill radius, since the opening farm has no swine herd.
- Donation bypass (UM-8): source-verified only.
- No full scored run was executed.
