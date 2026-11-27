# Stage 6 — Profit

**Design intent.** The prompt asks whether a fixed-seed 365-day year makes erosion/runoff costly, or whether the externality is cosmetic.

**Exposed / reachable / functional**

- Costs are real: lost P/K reduces fertility (yield), topsoil loss reduces quality (yield), a runoff complaint docks standing (NAV via `standingCents`) and `respond_to_complaint` charges cash (`community.ts:689-698`). `environmentalQualityBreakdown` is folded into NAV (`scoring.ts:438`), and the paired `environmental_steward`/`environmental_neglect` drivers exist (`src/farmbench/runner/lifecycle-drivers.ts:186-194`, `:570-580`).
- Seeds 2/3 of the scripted reference year are profitable (`docs/reference/scripted-year-baseline.json:26-42`), so a conservation strategy could in principle pay.

**Broken / missing for an AI agent**

- `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`) has **no erosion/runoff lens** — the steward/neglect arms vary structure condition, soil fertility (N/P/K setpoints), compaction/stone, standing and honey grade, not erosion-driven loss. The standing arm is a partial proxy only.
- The prompt's example seed 1 is unprofitable (`docs/reference/scripted-year-baseline.json:16-21`), and the scripted driver does not choose tillage/residue or answer complaints, so no committed year shows the conservation edge paying.
- Because read-side runoff is understated (slope 0), an agent optimizing from observations cannot reliably choose cover/tillage to minimize the real NAV debit.

**Fix.** Add an `erosion_runoff` lens with paired careful/control opening (cover/residue/tillage) and publish NAV deltas on a profitable seed; align read-side runoff with settlement first.
