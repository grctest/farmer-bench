# Stages 6–7: Appeal gate and probe

## Stage 6 — Appeal gate

| Field | Value |
|---|---|
| Tool | `appeal_contract_default` (`market-channels.ts:218`) |
| Precondition | buyer is blacklisted (`235-244`) |
| Evidence gate | `appealEvidenceSatisfied` (`marketing-contracts.ts:174-189`; called `market-channels.ts:245`) |
| Fee | 25,000c (`257-264`) |
| Outcome | `granted = true` after the gate (`279`) |
| Restore | standing +10 and blacklist cleared (`302-310`), reputation restored (`363`, `195-218`) |
| Evidence class | source-verified |

The gate itself is sound: it needs a non-empty evidence string plus corroborating state (a `buyer_default:` marker, a safety-inspection sign-off, or a filed force-majeure record) and refuses caller booleans (`ignoredArgs`, `280-284`). A seeded `reviewDraw` is computed but never used to decide `granted` (`265-279`).

But every accepted evidence source is unwritable in the current tree:
- `buyer_default:` — no writer (F35-1).
- `safety_inspection_done:` / `SAFETY_INSPECTION_DONE` — read at `marketing-contracts.ts:184-185`, `267-268`, `observe-views.ts:1389-1391`, but no writer found (`rg SAFETY_INSPECTION|safety_inspection`).
- `state.forceMajeure.filed` / `zeroTicks >= windowTicks` — the only writer is `fileForceMajeureRecord` (`marketing-contracts.ts:232`), which has no caller and no registered `file_force_majeure` tool; the appeal denial names `evidenceTool: 'file_force_majeure'` (`market-channels.ts:253`) but that tool does not exist.

Additionally the precondition cannot be met because the blacklist is never written. The appeal is therefore unreachable (F35-1, F35-2).

## Stage 7 — Probe (with vs without appeal)

Not run: a dispatcher probe is not authorised by the audit brief. By source, both arms are unreachable, so there is no observable cash or reputation difference to probe. Expected source-level result: no default run can produce a blacklisted buyer, so no appeal can be granted, so no cash or reputation is restored.
