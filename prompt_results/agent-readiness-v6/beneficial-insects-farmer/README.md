# 61 — Beneficial-insects farmer audit

Verdict: **Partially functional**
Technical support: **Partially functional** (field loop live; greenhouse counter and residual settlement narrowing flawed)
Economic viability: **Not verifiable / not demonstrated** — no fixed-seed persona run was re-probed; source arithmetic (below) only shows break-even is possible at high pressure × high crop value. Generic reference seeds 1–3 are unprofitable per `README.md` (committed-artifact) and prove nothing about this persona.

Method: source-first trace TOOL_REGISTRY→schemas→availability→validate→invokeTool→handler→engine→agronomy tick→observation→ledger/NAV→invariants. Docs read: §1 lat list (direct reads; `lat_locate` returned no sections for the three queries, so lat.md files were read directly), root `README.md`, `CHANGELOG.md`. Runtime **not re-probed** (no tests/scripts/providers run); every material claim is labelled source-verified / committed-artifact / historical.

Resolved items (per prompt §Current notes, re-verified at current symbols, not re-reported): H-61-1 `cropRelevantBeneficialSuppression` narrows to crop-relevant guilds, exactly 1 with no release (`beneficials.ts#cropRelevantBeneficialSuppression`); M-61-2 profiles + active releases published (`observe.ts` catalogues, `observe-alerts.ts#activeBeneficialReleaseView` caller); M-61-3 cap counts active only (`beneficials.ts#releaseBeneficials`).

Still open (confirmed at current owners): M-61-1 (residual branch), L-61-2. New findings in `findings-and-fixes.md`: N61-1..N61-5.

| Stage | Doc | Gate |
|---|---|---|
| 1 Orientation | 01-orientation.md | Partial |
| 2 Profiles | 02-profiles.md | Pass (field) |
| 3 Release | 03-release.md | Partial |
| 4 Suppression | 04-suppression.md | Partial |
| 5 Neutrality | 05-neutrality.md | Pass (field seam) |
| 6 Spray interplay | 06-spray-interplay.md | Partial |
| 7 Profit | 07-profit.md | Not verifiable |

Seed/ruleset/horizon for any evidence: none probed. Intended persona probe would be `--seed 1`, single ruleset, opening scenario as-is, 365 days — recorded here as *not run*, not as evidence.
