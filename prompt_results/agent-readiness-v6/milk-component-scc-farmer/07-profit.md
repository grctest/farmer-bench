# 7 — Profit (prompt 71)

**Verdict: Not established** (source-verified; runtime not re-probed).

Price stack at sale (stage 3/6): catalog base × certified/welfare/quality
multipliers × component/SCC/skill net multiplier (clamped ≈0.7–1.25 before
skill) × (1−dumpShare, dead per MC-05) × (1−spoilageShare). Premium grade is
reachable only when derive() yields fat ≥3.5 **and** protein ≥3.0 **and**
SCC ≤200k with net ≥0.95 — fat crosses 3.5 only around DIM ≥ ~110
(stage=(DIM−30)/210; 3.2+0.8·stage ≥3.5 ⇒ stage ≥0.375 ⇒ DIM ≥ ~109, absent
mastitis/SCC drag), i.e. after peak yield, when Wood-curve volume is falling.
The SCC premium band (≤100k cells/mL = 100 in herd units) is tighter than the
collect/sale block (400k) and the calibrated reject (750k) is unreachable on
collect/sale because `milkAndBlock` blocks >400 first — the 350–500k penalty
band is reachable only in 350–400k.

Strategy comparison (source arithmetic only): premium strategy pays test/treat
costs (800¢/test, vet fee per treatment) and cooler service (4500¢) to defend
a ≤25% multiplier on a thin catalog base; high-SCC/warm strategies lose via
binary dumps at collect (units decremented, l.1631-1667) rather than price.
Whether any fixed-seed 365-day run nets positive cash/NAV for this persona
cannot be claimed without a run — none was performed. Reference-year
profitability (README, committed-artifact) is a different driver and is not
evidence here.
