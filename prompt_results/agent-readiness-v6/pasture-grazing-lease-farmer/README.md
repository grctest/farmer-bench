# FarmBench audit — the pasture and grazing-lease farmer (prompt 81)

Overall verdict: **Partially functional** (source-only; runtime NOT re-probed)
Technical support: Partial — the leased-field path (lease_pasture → field pastureAcres → nightly regrowth + pastureIntake → feed sufficiency, rent day1/215) is wired, but the paddock rotation loop is **deadlocked from a fresh opening**, paddocks can be established free with caller acres/forage and grazed for caller days, and stocking density aggregates acres whose forage is never eaten.
Economic viability: **Not verifiable** — and trivially gameable via the free-paddock mint (F-GRAZE-2), so no profitability claim is meaningful until that closes.

Evidence class: **source-verified** unless labelled. No bash/tests/lint/typecheck/lat/providers run. Horizon 365 days, single ruleset.

## Index
Stages 1–7: `01-orientation.md`, `02-leasing.md`, `03-rotation-and-enabling.md`, `04-growth-and-recovery.md`, `05-stocking.md`, `06-reserves-and-condition.md`, `07-profit-and-repeatability.md`; plus `findings-and-fixes.md`, `verification.md`.

## Top findings
1. **Critical F-GRAZE-1:** fresh paddocks can never be entered — `establish_paddock` hard-codes `restDays:0`, rotation/grazing require ≥21, the only rest increment is resting the *vacated* paddock, which requires an already-rested destination, and no Night caller increments paddock rest. Opening scenario seeds no paddocks. Advertised rotation is unreachable without exploiting caller-supplied `fromPaddockId` (and even then a rested destination must exist).
2. **High F-GRAZE-2:** `establish_paddock` is free with caller acres/forageKgHa (unbounded finite), `graze_paddock` accepts caller `days` with no calendar/cash bound, and intake credits feed-reserve value at nominal cents/kg — a forage mint. `fence_check repair:true` also repairs free.
3. **High F-GRAZE-3 (prompt F1):** `pastureIntake` debits only the first eligible field while stocking density aggregates all `pastureAcres` — second leased fields dilute the overstock penalty and are never eaten.
4. **Resolved in current source (prompt F3):** the 65th-paddock public path now returns `RECORD_CAP_EXCEEDED` (`housing.ts:422-428` via result type) instead of throwing; the engine-only `establishPaddock()` wrapper still throws TypeError (by design, `housing.ts:437-440`).
