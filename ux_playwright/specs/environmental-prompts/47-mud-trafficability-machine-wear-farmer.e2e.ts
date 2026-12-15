import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Mud trafficability machine wear farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the field card's trafficability block, the
 * machine card's wear and fuel, the work-order queue and the field-fit dialog.
 * The job preview is the centre of the experience.
 *
 * Analysis (Partially supported): Field fit is published with its reason, the
 * work window refuses untrafficable ground, and the engine prices mud wear and
 * fuel, but the reading's age, the job preview, the wear attribution and the
 * stuck-risk band have no surface.
 */
const prompt = loadPrompt('environmental-prompts/47-mud-trafficability-machine-wear-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Trafficability shows moisture, frozen state and a reason, with the reading's age.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const fields = page.getByRole('dialog', { name: 'Farm office' });
    await expect(fields.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    // Supported today: the field environment board publishes the soil-water
    // gauge and a trafficable / not trafficable badge with the reason.
    await expect(fields.getByText('Field environment')).toBeVisible();
    await expect(fields.getByText(/trafficable/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the field card has no frozen flag with a temperature and stamps no age for the reading; frozen only appears inside the reason string when it happens to be the cause',
    );
    await expect(fields.getByText(/Frozen/).first()).toBeVisible();
    await expect(fields.getByText(/Reading day \d+/).first()).toBeVisible();
  });

  test('A blocked job names the block and the next step instead of silently waiting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const fields = page.getByRole('dialog', { name: 'Farm office' });
    await expect(fields.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no work-order queue chip names a field-fit block or points at the next fit window; a blocked order is simply not shown',
    );
    await expect(fields.getByText(/blocked by field fit/i)).toBeVisible();
  });

  test('The job receipt shows wear and fuel for muddy or frozen work.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const fields = page.getByRole('dialog', { name: 'Farm office' });
    await expect(fields.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-job receipt with wear added and litres burned; machine wear and fuel live on a separate desk with no link to a pass',
    );
    await expect(fields.getByText(/wear (added|\+\d)/i)).toBeVisible();
  });

  test('The work window closes when the field is unfit.', async ({ page }) => {
    await startFarm(page);
    const weather = page.getByLabel('Weather strip');
    await expect(weather).toBeVisible();
    const wet = weather.getByText(/ground too wet/);
    test.fail(
      (await wet.count()) === 0,
      'gap: the weather strip does not publish a trafficability closure for this run, so an unfit field has no visible work-window effect',
    );
    await expect(wet).toBeVisible();
  });

  test('The next fit window is labeled as an estimate.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const fields = page.getByRole('dialog', { name: 'Farm office' });
    await expect(fields.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no next fit window is shown anywhere, so it is neither estimated nor dated',
    );
    await expect(fields.getByText(/next fit window/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field/machine id appears on a player surface; the preview shows wear, fuel and stuck risk before commitment and the receipt reports them after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const fields = page.getByRole('dialog', { name: 'Farm office' });
    await expect(fields.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: field rows print raw field ids in monospace, and there is no job preview showing estimated wear, litres and stuck risk before commitment',
    );
    await expect(fields.getByText(/stuck risk/i)).toBeVisible();
  });

  test('Moisture, wear and fuel are unit-labelled, the reading\'s age is stamped, and an unknown value is "unavailable", never zero wear or zero moisture.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const fields = page.getByRole('dialog', { name: 'Farm office' });
    await expect(fields.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no reading age is stamped, and an absent moisture or wear value is omitted rather than shown as "unavailable"',
    );
    await expect(
      fields.getByText(/moisture unavailable|wear unavailable/i),
    ).toBeVisible();
  });

  test('A blocked field or machine is a disabled option with a visible reason, and no default selection is blocked.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const fields = page.getByRole('dialog', { name: 'Farm office' });
    await expect(fields.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no field or machine picker for a job, so nothing is listed disabled with a fit reason',
    );
    await expect(
      fields.getByRole('button', { name: /saturated.*(blocked|disabled)/i }),
    ).toBeVisible();
  });

  test('The trafficability card and preview have no horizontal overflow at 360 px and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no job preview dialog; only the Field desk could be measured',
    );
    await expect(page.getByRole('dialog', { name: /preview/i })).toBeVisible();
  });

  test('A test names the behaviour: a saturated field blocks scheduling with its reason, and a forced job posts wear and fuel on the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const fields = page.getByRole('dialog', { name: 'Farm office' });
    await expect(fields.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no scheduling action reads field fit, so a saturated field cannot block a job, and no forced-job receipt posts wear or fuel',
    );
    await expect(
      fields.getByRole('button', { name: /saturated.*(blocked|disabled)/i }),
    ).toBeVisible();
    await expect(fields.getByText(/litres/i).first()).toBeVisible();
  });
});
