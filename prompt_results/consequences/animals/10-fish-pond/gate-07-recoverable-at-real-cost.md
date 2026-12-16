# Gate 7 - Recoverable at real cost

Prompt `10-fish-pond` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Recovery actions**: `manage_fish_pond` care at `POND_CARE_COST_CENTS` 500 with ration,
  `aerate_fish_pond` 800c, `treat_fish_pond` 1200c, `repair_fish_pond` 400c/point, water wait,
  rebuild.
- **Once-only guards**: one care visit per pond-day (`ALREADY_CARED`); aeration/treatment stamps
  per day; paid repair restores bounded condition.
- **Worker gate**: care requires an available worker (`WORKER_UNAVAILABLE` with `hire_worker`).
- **Residual damage**: survival, health history, structure wear, residue and disposal debt stay.
- **Ledger/NAV**: each paid action posts feed/cash (care) or its own cost entry.

Result: **PASS**.
