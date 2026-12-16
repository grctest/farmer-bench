import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Stance-freeze farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the AI run setup card's conduct picker, the
 * fairness page in Records and the settlement comparison strip.
 *
 * Analysis (Not supported): The engine can label a run with a prompt-only
 * conduct stance and already computes a measured separability report, but no
 * dashboard mode offers a conduct picker, a fairness page or a settlement
 * comparison, and a run's stance is absent from the run header and manifest; it
 * survives only in server settings and result provenance.
 *
 * Results (prompt_results/agent-extra-readiness/information/stance-freeze-farmer):
 * verdict ready-with-findings across 8 audited stages; findings 2 high
 * (S1 runPersona cannot vary stance - persona is a fixed script plus label,
 * S2 the separability verdict is computed but never gates anything), 3 medium
 * (S3 the shipped persona matrix is not separable, S4 custom has no guidance
 * input, S5 stance is not persisted with the run), 2 low (S6, S7). The freeze
 * half holds: stance reaches only the prompt, never FarmState, a tool payload
 * or settlement.
 */
const prompt = loadPrompt('extra-prompts/information/11-stance-freeze-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The stance label appears in the fairness bundle and nowhere in the farm state.', async ({
    page,
  }) => {
    await startFarm(page);
    const farmstead = page.getByRole('region', { name: 'Farmstead' });
    await expect(farmstead).toBeVisible();
    expect(
      await farmstead.innerText(),
      'no stance label leaks into the farm state',
    ).not.toMatch(/\bstance\b/i);
    test.fail(
      true,
      'gap: no fairness bundle exists and no conduct picker is offered anywhere in Guided Farm; the run header and manifest have no stance field at all',
    );
    await expect(page.getByText(/fairness bundle/i)).toBeVisible();
  });

  test('The settlement comparison shows cash, NAV and outcomes for each stance run.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement comparison strip, so no per-stance cash, NAV or outcome rows exist',
    );
    await expect(page.getByText(/settlement comparison/i)).toBeVisible();
  });

  test('The separability verdict is a measured value with its threshold, not prose alone.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: no separability measure or threshold is displayed anywhere in the Guided Farm - S2 shows buildStanceSeparabilityReport has no in-repo production caller, and S3 shows the shipped persona matrix returns separable: false against the 50% threshold',
    );
    await expect(page.getByText(/separability/i)).toBeVisible();
  });

  test('Any settlement difference between stance runs is surfaced, not averaged away.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: there are no stance runs to compare and no difference verdict; the fairness page does not exist',
    );
    await expect(page.getByText(/settled identically|settlement differs/i)).toBeVisible();
  });

  test('No run id, tool name or raw payload appears on the setup or fairness page; runs are compared by stance, seed and day.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: no stance setup or fairness page exists, so there is no comparison by stance, seed and day',
    );
    await expect(page.getByText(/stance, seed, day/i)).toBeVisible();
  });

  test('The stance picker is a labelled radio group with a description and the fixed-rules line; the seed can be reused in one action.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no stance radio group and no "same seed as this run" shortcut - S1 shows runPersona has no stance input, so the shipped harness cannot even run the same script across stances',
    );
    await expect(page.getByRole('radio', { name: 'Patient' })).toBeVisible();
  });

  test('The fairness bundle shows the measured separability, its threshold and the sample size, not prose alone.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: no fairness bundle exists with a measured separability, a threshold or a sample size - the report computes separabilityPct with a 50% threshold, but S2 shows nothing publishes it and S3 shows the only measured matrix fails it',
    );
    await expect(page.getByText(/separability threshold/i)).toBeVisible();
  });

  test('The stance label appears in the run header and fairness bundle only, and a tool payload viewer shows no stance field.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: no run header carries a stance label and no tool payload viewer exists to show its absence - S5 adds that the stance is not persisted in the run manifest or FarmState, so the header could not read it',
    );
    await expect(page.getByText(/no stance field/i)).toBeVisible();
  });

  test('At 360 px the comparison table has no horizontal overflow, targets are 44 px, and axe is clean with the fairness page open.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no fairness page or comparison table to open, and dock controls are below 44 px',
    );
    await noOverflow360(page);
    await axeClean(page);
    await expect(page.getByText(/comparison table/i)).toBeVisible();
  });
});
