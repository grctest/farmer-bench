# Stage 1 — Program identity (`grazing_disaster`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | One definition `DISASTER_PROGRAMS.grazing_disaster` (`tools/registry/programs.ts:81-93`); `apply_grant` and `claim_disaster_aid` are unique registry entries. |
| Reachable | PASS | Both tools are phase `M/A/E`, non-placeholder. |
| Executed | PASS | `apply_grant` evaluates the definition (`programs.ts:320-342`); `claim_disaster_aid` calls `evaluateDisasterAid` (`disaster-aid.ts:141-156`). |
| Effective | PASS | Distinct rate 6,000¢/acre and pool 1,500,000¢ (`engine/disaster-aid.ts:22-35`); `pasture_records` + `loss_evidence` documents (`programs.ts:86`; `disaster-aid.ts tool:25-29,131-135`); 45-day lag. No caller amount/rate key is read. |
| Observable | PASS | `get_disaster_aid_status` publishes grazing status — but see GD-03. |
| Settled | PASS | Scheduled `grant_payment` → `grantReceiptsNight`. |
| Repeatable | NOT PROBED | — |

**Doc check (committed-artifact).** `lat.md/information-programs.md:29` and `lat.md/environmental-systems.md:9-21` describe event-linked grazing aid from drought/pasture failure; the claim path matches, the `apply_grant` path does not (GD-01). Runtime **not re-probed**.
