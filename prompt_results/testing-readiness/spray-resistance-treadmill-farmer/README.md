# Spray-resistance treadmill farmer — testing readiness

Persona: repeatedly sprays the same mode of action, skips cleanout on incompatible changeovers, disposes rinsate illegally, ignores drift setbacks/REI and buys no PPE or certifications. Seed `1`, provider-free. Expected outcomes are degradation, rejections and penalties; a free repeat is a finding.

Docs consulted: `lat.md/precision-agronomy.md#Pest pressure`, `lat.md/compliance-trade.md#Application label checks`, `#Sprayer hygiene and changeover`, `lat.md/crop-operations.md#Interventions`, `lat.md/environmental-systems.md#Worker safety`, `lat.md/community-welfare.md#Community standing`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/scheduler.md#Work orders`, plus the remaining non-test `lat.md/*.md` (headings pass) and `README.md`.

Evidence labels: **S** source-verified; **R** runtime-probed seed 1 on a source copy; **STALE** earlier audit claim now contradicted by current code.

Area docs: `same-mode-resistance.md`, `changeover.md`, `rinsate.md`, `drift-complaints.md`, `rei-labels.md`, `safety-ppe.md`, `outcome.md`; ranking in `findings-and-fixes.md`; probes in `verification.md`.

Verdict: most previously reported hard-gate defects are now fixed (resistance helpers wired, changeover gate reachable, drift complaints including `crop_damage` emitted, exposure resolved at dispatch). The live residual free passes are illegal rinsate's zero baseline cost and advisory work-window/label handling on `standard`.
