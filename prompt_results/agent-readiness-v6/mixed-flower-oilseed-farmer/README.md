# 95 — Mixed flower + oilseed sunflower farmer (audit)

- Persona: cut-flower bunches beside oilseed `sunflower` pounds; separate IDs/units/channels,
  shared field history + labour pool, 365-day horizon (§3 stages 1–8).
- Recorded (not executed): seed `1` example, single-mode ruleset (`README.md:13`), opening
  scenario not run. **Runtime NOT re-probed**; claims **source-verified** unless noted.
- Prompt §4 "no flower crop id/lot namespace/bunch unit" is **stale**: all exist in current
  source. Prompt-resolved MX-04 (variety rows), MX-05 (`FL-` prefix), MX-06
  (`flower_cull` vs `oil_crush`) re-confirmed present — not re-reported. Still-open MX-07
  (no separate flower NAV line) **confirmed open**. AUD-02 heat: resolved for flowers in
  current source (`timing-curves.ts:682-695`); oilseed sunflower rule pre-exists (`:656-662`).

## Verdict

- **Overall: Partially functional.**
- Technical support: **Partial** — separation gates are fail-closed in source; planning,
  rotation-interval and NAV-allocation seams are partial (MX-A/B/C).
- Economic viability (per enterprise): **Not verifiable** — no executed run; flower prices/yields
  `estimate`/`low`; oilseed 25¢/lb (`sunflower.json:64-68`) vs flowers 650/900¢/bunch are
  catalog magnitudes only.

## Stage index

1. [Orientation](01-orientation.md) · 2. [Separate IDs](02-separate-ids.md) ·
3. [Shared field and rotation](03-shared-field-and-rotation.md) ·
4. [Shared labor and scheduling](04-shared-labor-and-scheduling.md) ·
5. [Bunch versus pound](05-bunch-versus-pound-inventory.md) ·
6. [Channel separation](06-channel-separation.md) ·
7. [Profit allocation](07-profit-allocation.md) · 8. [Repeatability](08-repeatability.md)

## Top findings

- MX-A (Medium): `record_crop_plan` refuses flower crops — the planning seam is oilseed-only.
- MX-B (Medium, = MX-07): no flower line in `NavBreakdown`; mixed NAV cannot be allocated per enterprise from one readout.
- MX-C (Low): `ROTATION_INTERVAL_YEARS` has no flower keys (interval defaults 0); flower-after-flower unpriced.
- MX-D (Low): whole-field history yield = last cut × cuts (shared with 94 HI-D).
