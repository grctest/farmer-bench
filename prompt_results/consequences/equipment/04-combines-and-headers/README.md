# Consequence audit — combines and headers (fresh source-only analysis)

## Scope

Four catalog assets: `combine_class7` (harvest, unload, transport; 4 ac/h; 32 L/h; 350 bu tank), `combine_class9` (harvest, unload, transport; 7 ac/h; 45 L/h; 420 bu tank; T2 qualification), `grain_header_20ft` (combine mount; 6.1 m; 8 kph; soybean, winter_wheat, oats, barley, canola, dry_bean), `corn_header_8row` (combine mount; 6.1 m; 8 kph; corn, corn_early, sorghum, sunflower). Opening combines/headers use catalog ids as both `machineId` and `equipmentId`; purchased units get generated `machineId`. Combine/header pairing recorded separately. Trucks, bins, dryer, fields and markets are coupling paths only. Every row covers header mismatch, rotor/cracked-grain settings, rock/stones, moisture/grade, tank/unload capacity, shared hauling, cleaning/contamination, worker safety, paid repair and buyer refusal.

## Overall verdict: Partially functional

Header mismatch, rotor/cracked-grain loss, rock ingestion, moisture-coupled loss, stone dockage, tank/unload gating, header breakage, fire/spill seams, repair and once-only settlement all verify with live callers. Two bounded gaps remain: wet-grain cross-lot heating contagion inside one structure is partial, and grain-path cleanout between crops rides the generic fouling seam without a harvest-specific record.

## Technical result: Partially functional

The harvest chain (header/combine setup through field loss, grain quality, downtime, storage, refusal, ledger/NAV) traces end to end at the source level. The two open gaps are narrow and honestly bounded: no silent regrade, reset, mint or laundering was found.

## Economic result: Not verifiable

Source-only audit. No runtime probe was run and no tests/lint/typecheck/`lat check`/providers were executed. Harvest-loss, dockage, drying and resale dollar outcomes require a probed run and are not claimed.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`. Horizon 365 days; 730 days for stored-lot/year-memory claims; `realism_v1` noted for zoned harvest. Runtime NOT re-probed; no authorized probe requested or run.

## Evidence classes used

- **source-verified**: symbol read in current source with a live caller traced in this pass.
- **committed-artifact**: file/symbol present in the snapshot but caller chain not fully re-traced here.
- **historical**: prior `prompt_results/` content, used only as a lead, never as proof.
- **runtime-probed**: not used; no probing occurred.

## Gate summary

| Gate | Verdict | Evidence class |
|---|---|---|
| 1. Triggerable and reachable | Holds | source-verified |
| 2. Immediate and stateful | Holds | source-verified |
| 3. Progressive and bounded | Holds | source-verified |
| 4. Propagating | Holds | source-verified |
| 5. Persistent | Holds | source-verified |
| 6. Observable and actionable | Holds | source-verified |
| 7. Recoverable at real cost | Holds | source-verified |
| 8. Valued and refused correctly | Partially holds (F-C4 co-storage coupling) | source-verified |
| 9. Settled and durable | Holds | source-verified |
| 10. Repeatable and economical | Partially holds (technical only; economics not verifiable) | source-verified |

## Coverage caveats

- `hasCombineLossApplied` plus deterministic lot ids guard duplicate loss/dockage; this is a structural reading, not an executed replay proof.
- Combine fire rides the shared machinery Night fire seam; no harvest-specific ignition tool exists or is claimed.
- Grain-path cleanout between crops uses the generic implement-fouling seam; no harvest-specific cleanout record was verified.
