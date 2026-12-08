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

Two of the three accepted evidence sources are writable:
- `buyer_default:` — no writer (F35-1).
- `safety_inspection_done:` / `SAFETY_INSPECTION_DONE` — written by the registered `complete_safety_inspection` tool (`labor.ts:2177-2214`) through `completeSafetyInspection` (`safety.ts:313-360`); booking is `schedule_safety_inspection` (`labor.ts:2099-2172`). Read at `marketing-contracts.ts:184-185`, `267-268`, `observe-views.ts:1389-1391`.
- `state.forceMajeure.filed` / `zeroTicks >= windowTicks` — written by the registered `file_force_majeure` tool (`compliance.ts:805-861`), which calls `fileForceMajeureRecord` (`marketing-contracts.ts:232`) with tick counts derived from non-trafficable fields.

The precondition (a blacklisted buyer) still cannot be met because the blacklist is never written. The appeal is therefore unreachable through F35-1 alone; F35-2 is invalidated.

## Stage 7 — Probe (with vs without appeal)

Not run: a dispatcher probe is not authorised by the audit brief. By source, both arms are unreachable, so there is no observable cash or reputation difference to probe. Expected source-level result: no default run can produce a blacklisted buyer, so no appeal can be granted, so no cash or reputation is restored.
