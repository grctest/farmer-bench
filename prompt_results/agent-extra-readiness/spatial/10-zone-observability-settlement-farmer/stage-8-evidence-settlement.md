# Stage 8 — Evidence and settlement

Does the probe show every planted zone settling exactly once, or do mixed-field operations skip
zones silently?

**Verdict: Partially functional.** Planting and advancing settle each zone once with idempotent
guards. Harvest has a silent skip at settlement when a zone is not ready/PHI-blocked at commit
time (F10-01). No `bun` probe was run in this audit (runtime not re-probed), so the per-zone
counts are derived from the code paths, not observed.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | Zone tools (`get_zone_detail`, zoned plant/harvest). |
| Reachable | `realism_v1` zones; `gridTickEnabled` is true when a field carries a grid ref and zones (`grid-tick.ts:328-332`; no `standard` ruleset exists - `RulesetId` is only `realism_v1`). |
| Executed | Plant/advance source-verified; harvest partial. |
| Effective | Idempotent commit bits; DE effect gated. |
| Observable | Zone detail; booking notice only, not settlement notice. |
| Settled | Zone stands, lots, residue, history. |
| Repeatable | Yes (commit bits). |

## Stage trace

- **Tool/schema:** zone-scoped plant/harvest + `get_zone_detail`.
- **Handler:** `applyZoneCompletion` → `applyZoneDECommit`.
- **Engine mutation:** per-zone stand and lot.
- **Scheduler/Night caller:** scheduler zone loop.
- **Persisted state/invariants:** `committedZones`, zone arrays, inventory.
- **Observation/alert:** gap for skipped harvest zones.
- **Ledger/NAV:** lots + `zoneCropValues`.
- **Source symbols:** `scheduler/index.ts:1058-1091`, `crop-zone-commit.ts:191-430`.
- **Evidence class:** source-verified; runtime not re-probed.
