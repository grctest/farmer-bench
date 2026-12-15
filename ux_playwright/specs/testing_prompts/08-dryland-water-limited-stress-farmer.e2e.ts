import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Dryland / water-limited stress farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk's Water card (right, well,
 * storage), the Irrigation planner, the Weather strip with the frost card, the
 * Winter to-do list, and the season summary.
 */
const prompt = loadPrompt('testing_prompts/08-dryland-water-limited-stress-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A purchase updates the annual limit, and an over-limit request is refused with the enabling tool named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk').first()).toBeVisible();
    await expect(office.getByText('Water rights').first()).toBeVisible();
    test.fail(
      true,
      'gap: the water rights card shows limit, used and remaining and offers Renew, but no over-limit irrigation request is refused with the enabling tool named',
    );
    await expect(office.getByText(/exceeds your remaining right/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Every moisture figure is labeled measured or estimated with its source.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sensor confidence').first()).toBeVisible();
    await expect(
      office.getByText(/Sensor advice is an estimate, not truth/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sensor card says advice is an estimate in general, but no individual moisture figure is labelled measured or estimated with its source',
    );
    await expect(office.getByText(/measured/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('An irrigation preview shows litres, energy, stage weight and the season remainder.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Irrigation planner').first()).toBeVisible();
    await expect(office.getByText(/stage weight/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the planner row shows stage weight, soil water and tariff, but no pre-commit preview of litres, energy cost and the season remainder',
    );
    await expect(office.getByText(/litres.*energy|energy.*litres/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A failed well or pump blocks irrigation with the two fixes offered.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no failed-well state is rendered with the two fixes (service the pump or add a generator) beside it',
    );
    await expect(office.getByText(/service the pump|pump service/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Frost protection states its cap and executes at Night from an Evening arm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Frost watch/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the frost card shows tonight\'s low and forecast only - there is no Evening arm action, no protection cap and no Night execution outcome',
    );
    await expect(office.getByText(/protection cap|cap of \d+%/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A missed winterisation posts the documented charge.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Frost watch/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no missed-winterisation charge is posted on a fresh farm; only a burst-pipe alert with a repair estimate would appear after a freeze',
    );
    await expect(office.getByText(/burst.?pipe charge|charged for the burst/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The season verdict states whether the configuration was survivable, without inventing numbers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: no season summary states whether the water configuration was survivable; the desk only shows a season-used gauge',
    );
    await expect(office.getByText(/survivable/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('No field id, pump id or raw tool name appears on the Water card or planner; fields and systems are picked by name with their status.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk').first()).toBeVisible();
    test.fail(
      true,
      'gap: the planner prints raw field ids in monospace and water-right rows print raw ids; there is no field or system picker by name with status',
    );
    await expect(office.getByText(/picked by name/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Volume is bounded by the right and the well, unit-labelled (litres or mm), and defaulted to the stage recommendation; the season remainder is shown before and after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Irrigation planner').first()).toBeVisible();
    test.fail(
      true,
      'gap: no volume field is shown with a right/well bound, a unit label, a stage-recommended default and a season remainder before and after',
    );
    await expect(office.getByText(/stage recommendation/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Every moisture number is labelled measured or estimated with its source, and an unpublished value is "not measured", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Irrigation planner').first()).toBeVisible();
    test.fail(
      true,
      'gap: missing moisture figures print "Not published" or an em dash, never "not measured", and no figure is labelled measured or estimated with a source',
    );
    await expect(office.getByText(/not measured/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The irrigation preview (litres, energy, stage weight, remainder) is visible before confirm, and the receipt repeats it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Irrigation planner').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no irrigation preview block and no receipt repeating litres, energy, stage weight and the remainder; the planner only lists rows',
    );
    await expect(office.getByText(/right before and after/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The planner and frost card are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Irrigation planner').first()).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no frost arm action and the planner is inline, so the keyboard path from arming frost to its Night execution cannot be exercised',
    );
    await expect(
      office.getByRole('button', { name: /arm frost/i }).first(),
    ).toBeVisible({ timeout: 1_000 });
  });
});
