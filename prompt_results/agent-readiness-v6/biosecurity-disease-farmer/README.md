# The biosecurity and reportable-disease farmer — agentic readiness audit

Narrow-strategy audit of FarmBench for an AI disease-containment officer: quarantine arrivals, vaccinate, certify movements, honour standstills, report notifiable pathogens, and depopulate with indemnity only when ordered, over a 365-day season.

## Overall verdict

**Partially functional.**

Verdict: original **Partially functional** -> enhanced **Partially functional** (unchanged).

- **Technical support:** The containment loop is substantially wired. `livestockSaleGate` is the single authoritative gate and is called before mutation at the live-head, product and processor outlets (`engine/livestock-sale-gate.ts:405`; call sites in `tools/livestock/registry-livestock.ts:2599`, `registry-livestock-sales.ts:363,1257`, `registry-livestock-depth.ts:283,517`, `tools/registry/markets.ts:1419`, `tools/registry/animal-care.ts:1293`). Movement certificates are minted from persisted history (`engine/livestock-movements.ts#issueMovementCertificate`), disease advances at Night (`engine/livestock-disease.ts#advanceHerdDisease` from `engine/livestock-tick.ts:1103`), and report/order/depopulation actions are live (`tools/livestock/registry-livestock-followups.ts:388-622`). Caller-trusted reportable declarations, an overwrite of a live order, an evasion-fine gap and a cold-chain disconnect remain (BF-01…BF-05).
- **Economic viability:** **Not verifiable.** No fixed-seed 365-day containment/outbreak margin exists. Indemnity is 50% of book value (`DEPOPULATION_INDEMNITY_RATE`), not a profit path, and generic reference profitability is not persona evidence.

### Enhancement pass

Re-verified against current source: original 7 findings -> 6 confirmed, 1 corrected (BF-04 stale caller claim; the Night path still omits vaccine efficacy), 0 invalidated, 1 new (NEW-01 Medium: the HPAI report gate only length-checks the evidence artifact id). Runtime not re-probed (seed 42, current ruleset, standard diversified farm, 365 days).

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | `stage-01-orientation.md` | Fully functional |
| 2 Prevention | `stage-02-prevention.md` | Partially functional |
| 3 Arrival control | `stage-03-arrival-control.md` | Partially functional |
| 4 Outbreak | `stage-04-outbreak.md` | Partially functional |
| 5 Standstill and sale gates | `stage-05-standstill-and-sale-gates.md` | Partially functional |
| 6 Depopulation | `stage-06-depopulation.md` | Partially functional |
| 7 Profit | `stage-07-profit.md` | Not verifiable |

Findings: `findings-and-fixes.md`. Verification record: `verification.md`.

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized; runtime is **not re-probed**.
