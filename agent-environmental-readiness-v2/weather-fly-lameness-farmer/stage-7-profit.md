# Stage 7 — Profit

**Design intent.** `lat.md/scoring.md#NAV and outcomes` makes NAV the single source of truth; the root `README.md:3-5` publishes a 365-day reference result; `lat.md/validity-evidence.md` describes profitability flags.

**What actually reaches cash/NAV.** Husbandry penalties are not cosmetic: `gainMultiplier`/`yieldMultiplier` reduce milk/egg/wool output (`livestock-tick.ts:400, 973`), welfare premium multiplies sale revenue (`registry-livestock-sales.ts:557-572, 707`), mortality reduces head count and future production, and `dip_footbath`/`fly_control`/`husbandry_task shear`/`checkBarnHygiene` post real ledger costs. Wool from shearing lands in a saleable product line. So a fixed-seed year can reward prevention and punish neglect at the margin.

**What breaks the profit proof.** (1) No lens-specific driver: `lifecycle-drivers.ts` defines `environmental_steward`/`environmental_neglect` but its counterfactuals (`lifecycle-drivers-environmental.ts:6-12`) cover only structure condition, soil fertility, compaction/stone, standing and honey grade — no fly/lameness/shear lens. (2) NAV ignores herd health/condition (`scoring.ts:392-395, 270-362`), so a carefully managed herd's terminal score is not higher except through accumulated cash and volume. (3) The reference year is seed-dependent: `docs/reference/scripted-year-baseline.json` records profitCents −470,673 / +883,993 / +1,511,275 for seeds 1/2/3; seed 1 is explicitly unprofitable and `reference:check` only enforces flag consistency, not a profitability floor. (4) The scripted driver is crop-and-layer only; it never exercises fly control, footbath or shear.

**Verdict for this stage.** Mechanics settle, but there is no published fixed-seed season in which this husbandry strategy is shown to earn a profit or clear a floor.

**Fix.** Add a `fly_lameness` careful/control driver and NAV counterfactual; make the scripted or a new scenario driver actually call `fly_control`, `dip_footbath`, `husbandry_task shear` and `manage_predation action=hygiene`; price herd health/condition into NAV or the environmental-quality adjustment.
