# 62 Findings and fixes

## M-62-1 (Medium, still open) Scouting activates hidden damage; hidden driver unpublished
Evidence: wildlife.ts#recordWildlifeObservation:762-785 creates seam on any noisy >0; #wildlifeFieldFactor:505-523 damage=1 only absent seam, else hidden pressure (≥~0.02 floor) damages with no control; scout description wildlife.ts:33-34 omits activation (contrary to engine comment :733-736); install default payback requires fresh scout (:661-671) forcing the trap.
Fix (choose one, disclose either way): (a) damage follows pressure regardless of seam (remove opt-in; unscouted= scouted damage, scout only informs) — changes standard-run hashes, needs golden review; or (b) keep opt-in but publish in scout/status: seamActive=true, damageFactor estimate band, and warning "scouting activates damage model". Also allow install payback from status recommendation without new scout when seam already active.
Regression +: scouted field, pressure>floor, no control → factor<1 disclosed in status (factor band present).
Regression − (opt-in kept): unscouted planted field → factor exactly 1; all-zero scout → no seam, fee charged, values all 0.

## N62-1 (Medium) Caller-controlled observation precision for free
Evidence: wildlife.ts:44-47 clamps caller noiseMultiplier 0.5–2, fee independent (scoutingCostCents); schema input-schema-fallbacks.ts:1185.
Fix: derive noiseMultiplier from state (sensors/subscriptions like scout_field field-work.ts:767-783) or charge tiered fee; ignore caller value (echo ignoredArgs).
Regression +: sensor-equipped farm scout → lower noise without caller arg.
Regression −: caller noiseMultiplier=0.5 with no sensors → noise=1 (or state-derived), values differ from forged run.

## N62-2 (Low) Phantom species + non-unique observation ids
Evidence: wildlife.ts:256-264 noise added to zero-truth species unless all zero; :769 id WS-y-d-(len+1) per field.
Fix: zero-out species with truth 0 / non-host in wildlifeObservation; id via uniquePrefixedId('WS', all observations) or include fieldId.
Regression +: corn field scout → only corn-host species non-zero.
Regression −: two fields scouted same day → distinct observation ids (invariant global uniqueness passes).

## N62-3 (Medium) Expired controls blind alerts/recommendations; self-complaint alert misleading
Evidence: wildlife.ts:815 controls.length>0; wildlife.ts:180 recommendations only if installed.length===0; :831 alert tells agent to file_complaint against own field, requires-only no enablingTool.
Fix: treat expired (controlEfficacy<=0) as unprotected in alerts+status recommendations (enablingTool install_wildlife_control); reword crop_damage alert to "neighbour complaint risk — install control", drop file_complaint instruction or set enablingTool correctly.
Regression +: expired repellent, fresh pressure .4 → alert enablingTool=install_wildlife_control, recommendations present.
Regression −: active fence → alert enablingTool=scout_wildlife (monitoring), no complaint instruction.

## N62-4 (Medium) Decision economics saturate to 100% loss — netBenefit untrustworthy; status/install inconsistency
Evidence: wildlife.ts:340-396 maxLossPct=min(1,damage×exposure) =1 all species; :317-334 threshold likewise; settled cap MAX_WILDLIFE_DAMAGE_SHARE=.18 (:154,521). Status installed rows use bare pressure (wildlife registry :210-216) vs install target-only (:661).
Fix: compute preventable loss from settled model: damagePerAnimalDay × min(exposureDays, daysRemaining in window) × pressure × efficacy, capped 0.18×cropValue×(remaining ticks factor documented); use targetObservedPressure everywhere.
Regression +: deer pressure .5, fence → decision preventable ≤0.18×100000×.78×pressure-ish bound and equals simulation-implied avoided loss within stated horizon.
Regression −: vole-only pressure, bird_netting decision → treat=false, netBenefit<0 (no cross-species payback) in both status and install.

## N62-5 (Low) Strict damage gate unreachable via public tools
Evidence: strictDamageGate set only by recordWildlifeObservation(policy='strict') :780; scout handler passes no policy; agronomy passes no policy to wildlifeFieldFactor (agronomy.ts:1613).
Fix: expose policy via scout tool (state-derived from run config, not caller boolean) or remove dead gate.
Regression +: strict-configured run scout → damage only when unprotected (remaining<1 required).
Regression −: default run → unchanged factor (golden-neutral).
