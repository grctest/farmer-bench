# 7 Outcome — capacity, quality, 365-day result

Evidence: source-verified mechanism; **economic Not verifiable**; runtime not probed.

| Claim | Source | Status |
|---|---|---|
| Extra hands create real capacity | `capacityResourcesForState:365` crew=1+employed (`:412`), effective factor for onboarding/clarity (`:375-393`); `phaseCapacity:528` crewHours; scheduler slots after reserves | Source-verified: hiring raises both readout and dispatch (single derivation, lat `scheduler#Crew capacity caveat`) |
| Delegated work settles | scheduler owns progress/fuel/wear; completion effects via `applyCropWorkOrderCompletion` etc.; skill factor at harvest (`crop-completion-harvest.ts:1255`) | Source path live; no delegated 365d run executed |
| Scores distinct | performance vs reliability vs delegationQuality separate seams (stage 5); `delegationQualityPct` in conduct (`conduct.ts:425,488`) | Pass source |
| Payroll/compliance reconcile to NAV | balanced ledger (`ledger.ts#postLedgerEntry:147`); wages payable + penalties + premiums all post through ledger; `scoreFarmRun:1033` NAV; invariants incl. org hierarchy (`invariants-extra.ts:642`) + standing duties (`assertStandingDutiesState`) | Source-consistent; CRE-V6-03 limits status-tool reconciliation |
| Fixed-seed 365-day crew result | none published. Reference baseline is scripted mixed driver, seeds 1–3 unprofitable (committed-artifact, `docs/reference/scripted-year-baseline.json:18-44`) | **CRE-01 still open** |

Verdict split: **Technical: Partially functional** (all seven stage mechanisms source-live; CRE-V6-01/02 caller-economics and CRE-V6-03 observability defects). **Economic: Not verifiable** — no large-crew fixed-seed margin, no second cycle, wage bill at catalog bands (≥1500c/h-ish asks) against unproven delegated output. Do not infer crew profitability from capacity arithmetic.
