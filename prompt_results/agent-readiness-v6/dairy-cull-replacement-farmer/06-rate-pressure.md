# 6 — Rate pressure (prompt 72)

**Verdict: Partially functional (advisory)** (source-verified; runtime not re-probed).

`replacementTargetForHerd` (`engine/livestock-genetics.ts:612`) =
`replacementRate` (l.362: cull+mortality−growth, each validated 0–1) × head,
default rates beef 0.15 / dairy 0.3 / sheep 0.2 / swine 0.4
(`DEFAULT_REPLACEMENT_RATES`, lat-published). Live callers confirmed:
`get_genetics` (`registry-livestock-depth.ts:827` — DC-02 resolved) and
`get_herd_status` replacement block (`foundation.ts:419`, defaults only).

But nothing downstream consumes the pressure: no tick, stocking, or pricing
caller reads `replacementTargetHead/Due` (grep: only the two read sites and
`replacementPressureView` l.648, itself read-only projection via
`projectHerdStructure` l.390). `lat.md/livestock-systems.md` Genetics section
says the same ("projections with no live caller in the tick"). The persona
must self-drive turnover; the tool only reports a rate. Friction: the
`get_genetics` caller can pass `cullRate:0` (or >1 → RangeError from
`replacementRate`, uncaught in the read handler — a thrown validation becomes
a harness-classified error rather than a domain rejection; verify in fix
testing) to zero `replacementDue` (DC-09).
