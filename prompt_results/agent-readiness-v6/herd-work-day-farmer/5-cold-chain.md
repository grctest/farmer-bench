# Stage 5 — Cold chain (fridge → vaccine efficacy → vaccination)

Gate verdict: **Partially functional** (source-verified). Power→fridge→efficacy→Night-risk chain is fully wired with live callers; efficacy loss is permanent and unrecoverable in-run (HW-A, High).

## Evidence matrix

| Link | Tool/engine | Mechanism | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| Night warming | `advanceHerdWorkNight` ← `createLaborSystem` (`labor-system.ts:844`) | unpowered: temp +4°C/night cap 20; excursion ≥9°C increments counter; powered: 4–6°C. Seam skipped only if absent **and** powered | `engine/herd-work.ts:562-599 checkVaccineFridge/advanceHerdWorkNight` | source-verified | Executed ✓ |
| Power truth | `powerAvailable(state)` | no power seam ⇒ true; gridUp ⇒ true; else generator usable × infra factor ≥ automation load | `engine/power-system.ts:215-224` | source-verified | Effective ✓ |
| Efficacy | `vaccineEfficacy(state)=max(0,1−0.1×excursions)` | cumulative, never reset | `engine/vaccine-efficacy.ts:6-9`; re-export `herd-work.ts:36` | source-verified | **Recoverable ✗ (HW-A)** |
| Consumer: diagnostic | `run_herd_diagnostic kind=vaccinate` | roll `< efficacy`; stores real efficacy | `herd-health-programme.ts:333-355` | source-verified | Effective ✓ |
| Consumer: husbandry | `husbandry_task vaccinate` | roll `< efficacy`; stores efficacy **1.0** (biosecurity BF-E) | `animal-care.ts:545-573` | source-verified | Effective~ |
| Consumer: Night risk | `advanceHerdDisease(vaccineEfficacy)` via coverage | stored dose efficacy ×0.25/dose in coverage | `livestock-disease.ts:226-294` | source-verified | Effective ✓ |
| Status | `manage_herd_work status` | fridgeTemp/excursions/efficacy published | `tools/registry/herd-work.ts:231-234` | source-verified | Observable~ |

## Trace (prompt: "prove how grid/generator state reaches efficacy and how agent recovers power")
- Grid/generator → efficacy: `reportGridOutage`/storm paths set `extendedSystems.power` (engine, `power-system.ts:227ff`); `powerAvailable` false only when grid down **and** generator missing/unfuelled/under-capacity for automation load. Night `checkVaccineFridge` reads exactly that predicate — no `manage_fridge` tool exists (registry grep-verified absence in herd-work entries; only `status` reads fridge).
- Recovery of **power**: agent tools exist outside herd-work — `get_power_status` (`operations.ts:1061`), `refuel_generator` (`infrastructure.ts:666`), generator install via automation assets — restoring power stops further warming (temp resets 4–6°C next Night).
- **Recovery of efficacy: none.** Excursions counter is append-only (`herd-work.ts:579`); no tool/action resets it, no new-vaccine-stock concept, no decay. 10 excursion nights ⇒ `vaccineEfficacy=0` forever ⇒ diagnostic/husbandry rolls always fail ⇒ no new vaccinations ever recorded, Night coverage from old records still expires in 1y. The farm's vaccine programme is permanently dead after one bad outage week, with status dutifully reporting 0. That's HW-A.
- Alert correctness: `herdWorkAlerts` fridge alert `enablingTool:'manage_herd_work'` (`:640`) — that tool cannot restore power or efficacy; correct hints would be `get_power_status`/`refuel_generator` (observe-alerts power alerts already use those, `observe-alerts.ts:1546-1547`).
- First-outage materialisation: absent seam + unpowered ⇒ temp 8°C night 1 (no excursion), 12°C night 2 (excursion 1) — verified arithmetic.

## Gate assessment
Exposed ✓ (no fridge tool — by omission), Executed ✓ Night, Effective ✓ until HW-A cliff, Observable ~ (wrong enabling tool), Settled n/a, Repeatable ✗ after 10 excursions.
