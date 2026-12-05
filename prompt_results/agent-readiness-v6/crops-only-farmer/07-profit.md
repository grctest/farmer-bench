# Stage 7 — Profit (crops-only)

**Gate verdict: Not verifiable (economic).**

| Trace element | Evidence (exact symbol) | Class |
|---|---|---|
| Ledger/NAV/invariants | Balanced `postLedgerEntry` (`ledger.ts:147`); NAV = cash + Σ lot values + growing-crop value − debt/obligations (`scoring.ts:559-631,1033`); `assertStateInvariants` per tick incl. work-order coverage, soils, stands, ledger (`invariants.ts:118-207`) and cash=ledger in summary tier | source-verified |
| Committed reference | Mixed scripted driver seeds 1–3 profit −23,045,970 / −27,508,202 / −16,597,981¢ with `harvestedCropLots: 0` on all three attempts (`docs/reference/scripted-year-baseline.json:14-44`) — the published driver never harvested a crop lot in the artifact, so it evidences neither crop profit nor crop loss for a crops-only persona | committed-artifact |
| Persona margin | **None found.** No crops-only fixed-seed driver/artifact in `runner/` traces; scripted driver is mixed crop-and-layer (`lat.md/runner-scripts.md:9`) | source-verified (absence) |
| Repeat/second cycle (source) | Rotation memory (4-season field history, `rotationAcceptance` priced penalties, zone histories merged) persists across year boundary; second-season planting on same field is mechanically supported; winter wheat is the exception (730-d horizon, disclosed via `requiresMultiYear`, CRO-V6-06) | source-verified |
| Guard failures | Input/label/window/insufficient refusals are non-destructive (state unchanged) in traced handlers; completion-time settlement failure is the exception (CRO-V6-05) | source-verified |

**Separate results:** technical Partially functional (CRO-V6-01 blocks a clean technical pass for the queued-planting path); economic **Not verifiable**. Historical CRO-01 remains open (CRO-V6-02).
