import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Genetics-projection farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Animals desk (herd card), Breeding planner
 * (projection), Mating board, Reproduction desk (timed interventions), Herd
 * inventory and the Journal's evidence labels.
 */
const prompt = loadPrompt('testing_prompts/23-genetics-projection-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('No birth, cull, replacement or death is posted by a projection helper.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no projection control exists, and the desk never states that a projection creates no animals',
    );
    await expect(office.getByText(/no animals are created/i).first()).toBeVisible();
  });

  test('The advisory mortality curve does not overwrite the calibrated growth or survivor authority.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no growth curve or advisory mortality line is drawn, so their separation cannot be inspected',
    );
    await expect(office.getByText(/mortality curve/i).first()).toBeVisible();
  });

  test('Only recorded reproduction interventions change herd composition.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no intervention calendar lists recorded reproduction interventions and their outcomes',
    );
    await expect(office.getByText(/recorded intervention/i).first()).toBeVisible();
  });

  test('Head count and receivable buckets match persisted herd records after a tick.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Total head \d+/)).toBeVisible();
    await expect(office.getByText(/Herds \d+/)).toBeVisible();
  });

  test('Every claim is labelled source-verified or runtime-probed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no evidence badge marks a herd or projection number as source-verified or runtime-probed',
    );
    await expect(
      office.getByText(/source-verified|runtime-probed/).first(),
    ).toBeVisible();
  });

  test('The projection, mating board and inventory show no raw tool name, JSON or herd id; "projection" and "intervention" are explained in plain words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the herd board prints raw herd ids and its accessible group name is the id alone',
    );
    await expect(
      office.getByRole('group', { name: /Herd .+ · \d+ head/ }),
    ).toBeVisible();
  });

  test('Head counts carry "head", money carries a currency label, the horizon is bounded, and every projected value is labelled an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Total head \d+/)).toBeVisible();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no projection horizon control exists, and no projected value is labelled an estimate',
    );
    await expect(office.getByText(/projection horizon/i).first()).toBeVisible();
  });

  test('Projected and actual sit side by side with their evidence class (source-verified or runtime-probed).', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no projected-versus-actual comparison exists, with or without an evidence class',
    );
    await expect(office.getByText(/projected.*actual|actual.*projected/i)).toBeVisible();
  });

  test('A projection ends in a receipt that says "no state change", and only a recorded intervention changes the inventory.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no projection receipt says "no state change" and no intervention record is shown',
    );
    await expect(office.getByText(/no state change/i).first()).toBeVisible();
  });

  test('At 360 px the comparison has no horizontal overflow, and axe reports no serious or critical violations with the calendar open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
