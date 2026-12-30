# 07 — Negative probe

**Question:** cut power or let service lapse — does the effect stop and wear
avoid double-charge?

**Result:** **Works for power cut and service lapse; one double-wear path
exists on the generator asset.** Cutting power stops the effect and stops wear;
letting condition reach 0 stops the effect with no further wear; however a
rule-bound `generator_auto_transfer` carrying an outage wears twice per Night.

## Power cut (seed 1)

`probes/probe-03-power-outage.seed1.ts` + `.out`:

1. Buy `auto_feeder` (linked `H-001`) and `security_camera`; bind `R-feed` and
   `R-cam`.
2. Night 1 (grid unmodelled): applied; condition 100 → 99; feed 2000 → 1880.
3. `report_grid_outage {days: 2}` → `OK`, `powerAvailable: false`.
   `get_power_status.available: false`;
   `get_automation_status.loadWithinBackup: false`; observation
   `infrastructure.power.pausedAutomation` names `AUTO-ASSET-1` with
   `reason: 'power_unavailable'`.
4. Nights 2–3: executions all `applied: false, reason: 'power_unavailable'`;
   feed stays 1880, condition stays 99. **No effect, no wear.**
5. Night 4 (outage expired): `applied: true` again; condition 99 → 98.

The outage also does not charge wear for the blocked Nights, and the
`power_unavailable` execution log appears once per rule plus once per asset
(the asset loop repeats the refusal) — correct, if verbose.

## Service lapse (seed 1)

`probes/probe-04-wear-service.seed1.ts` + `.out` (condition fixture at 2%):

- 2 → 1 → 0 on two working Nights (one point each).
- Once at 0: `no_execution_seam`, `AUTOMATION_RULE_ADVISORY` naming
  `service_automation`, condition unchanged.
- `service_automation` at 0 charges 180,000 ¢ once and restores 100; a second
  call returns `PRECONDITION_FAILED / NO_REPAIR_NEEDED` (no charge); the next
  Night applies again (100 → 99).
- `probes/probe-07-multiday.seed1.out` confirms no wear while the effect is
  applied (30 of 30 Nights) and no drift in either direction; letting the asset
  reach 0% by natural wear takes ~100 working Nights, so the wear-out cut-off
  itself is verified with the condition fixture in `probe-04`.

## Double-charge finding (generator)

`probes/probe-05-generator-double-wear.seed1.ts` + `.out`:

- Buy `generator_auto_transfer` + `security_camera`; bind `R-gen` and `R-cam`
  with `ruleType: 'security'` and exact `assetId`s.
- Grid-up Night: generator `applied: false` (notice-only, no wear),
  condition stays 100.
- `report_grid_outage {days: 2}`; two carried outage Nights:
  generator condition 100 → **98** → **96**, fuel 200 → 199 → 198.
- One point is `useAutomationAsset` from `executeAutomationAsset` because
  `AUTOMATION_GENERATOR_READY` counts as `didWork` while `gridUp === false`;
  the other is `wearGeneratorSwitch` in `advancePowerNight`. Two wear points
  per Night contradict the profile's `notice_only` effect class and the
  "once per asset per Night" contract.

## Notes

- The annual maintenance charge (first Night at/after install) and the
  residual-labour upkeep (`chargeAutomationLabourNight`, per-day once-keyed)
  are not power-gated: they still post while an outage has paused the fleet.
  That is defensible for an annual fee and residual hands, but an agent
  watching cash during an outage will see both postings.
- `set_automation` conflict protection stops two enabled rules sharing one
  `assetId`, so the only confirmed double-wear path is the generator's second
  writer.

