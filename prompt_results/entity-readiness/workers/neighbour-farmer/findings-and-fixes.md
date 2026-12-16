# Findings and fixes - `neighbour-hansen`, npc `npc-hansen`

## NBH-A1 - Home-life boundary is documentation-only (Low)

- Evidence: The neighbour is a catalog row plus standing state (`neighbours.json`; `community.ts`); there is no person or household simulation, which matches the prompt's boundary but means 'relationship' depth is limited to standing numbers.
- Fix: Keep as designed; state the boundary in the community status description so agents do not expect person-level interaction.
- Positive regression: Status makes clear that only standing and complaint history exist.
- Negative regression: No hidden person state is invented.
