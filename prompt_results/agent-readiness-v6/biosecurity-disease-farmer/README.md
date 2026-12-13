# Biosecurity and reportable-disease farmer - readiness audit

Persona: a disease-containment officer whose edge is a clean, saleable herd - quarantine of arrivals, scheduled vaccination, movement certificates, standstill compliance, notifiable-disease reporting and indemnified depopulation.
Prompt: `prompts/scenario-prompts/53-biosecurity-disease-farmer.md`.

## Fixed setup record

- Seed: `1` (the fixed setup any authorized probe would use).
- Ruleset: `realism_v1` (the only ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening: canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), livestock domain active once a herd exists.
- Horizon: 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`).
- No runtime probe was authorized or run. Runtime behavior below is **not re-probed**; every claim is source-verified or explicitly labelled otherwise.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. The containment loop is real and wired: Night disease draws stamp quarantine, the single sale gate enforces quarantine/standstill/withdrawal/clinical hold at every livestock outlet, movement certificates are state-derived, reportable orders exist, and depopulation settles a 50% indemnity plus a book-value write-off. Defects are in the trust and perception edges, not the core loop: a caller can declare most reportable diseases on a healthy herd (only HPAI requires evidence) and then claim indemnity; the advertised `manage_livestock` action constant is dead and the description omits handler-accepted actions; the engine-level depopulation helper still treats a missing head count as the whole herd, guarded only at the tool.
- Economic result: **not established**. No fixed-seed 365-day run was executed, so neither profitability nor loss is claimed. The 50% indemnity is a partial offset by construction, not a profit mechanism.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source-verified) |
| 2 Prevention | [stage-2-prevention.md](stage-2-prevention.md) | Functional (source-verified) |
| 3 Arrival control | [stage-3-arrival-control.md](stage-3-arrival-control.md) | Functional with a paperwork edge (source-verified) |
| 4 Outbreak | [stage-4-outbreak.md](stage-4-outbreak.md) | Functional with a caller-trust gap (source-verified) |
| 5 Standstill and sale gates | [stage-5-standstill-sale-gates.md](stage-5-standstill-sale-gates.md) | Functional (source-verified) |
| 6 Depopulation | [stage-6-depopulation.md](stage-6-depopulation.md) | Functional at the tool, latent engine default (source-verified) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - **Critical 0, High 0, Medium 2, Low 3**.
Method and evidence classes: [verification.md](verification.md).

## Evidence discipline

Material claims are labelled **source-verified** (read in current source), **committed-artifact** (a dated artifact), **runtime-probed**, or **historical** (prior report). No claim here is runtime-probed. Prior audit IDs are treated as historical hints only and each was re-derived from current source before being kept or dropped.
