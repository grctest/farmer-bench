# Pasture and grazing-lease farmer audit

Persona: a grass renter playing a full 365-day season through the public tool surface, whose edge is leased forage (pasture by acre or AUM), paddock rotation on rest/residual rules, and converting grass into herd condition without owning ground.

## Overall verdict

**Partially functional.**

- **Technical support:** the grazing loop is substantially implemented in source: `lease_pasture`, `assign_pasture`, `manage_pasture`, `check_rotation`, `rotate_pasture`, `graze_paddock`, `fence_check`, `heat_paddock_water`, `get_herd_status`, `get_field_status`, `get_lease_status`; `grazePaddock`, `restPaddockGrowth`, `checkRotation` and the stocking-density helpers exist at their current owners. One Medium unit-basis defect (AUM≡acre) and two Low defects remain.
- **Economic viability:** **not established.** Source-only audit; no fixed-seed 365-day run was authorized.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed.**

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source-verified) |
| 2 Leasing | [stage-2-leasing.md](stage-2-leasing.md) | Functional with caveat (F-81-1, F-81-2) |
| 3 Rotation and enabling | [stage-3-rotation-enabling.md](stage-3-rotation-enabling.md) | Functional (source-verified) |
| 4 Growth and recovery | [stage-4-growth-recovery.md](stage-4-growth-recovery.md) | Functional (source-verified) |
| 5 Stocking | [stage-5-stocking.md](stage-5-stocking.md) | Functional (source-verified) |
| 6 Reserves and condition | [stage-6-reserves-condition.md](stage-6-reserves-condition.md) | Functional (source-verified) |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Not verifiable (economic) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical, 0 High, 1 Medium, 2 Low.

Verification and limits: [verification.md](verification.md).

## Evidence labels

source-verified · committed-artifact · runtime-probed (none) · historical.
