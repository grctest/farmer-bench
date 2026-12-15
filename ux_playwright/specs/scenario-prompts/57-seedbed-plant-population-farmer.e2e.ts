import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Seedbed and plant-population farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Planting desk with a field card; a
 * Population guide; a Planter setup sheet; an Emergence monitor; a Replant
 * advisor; suggestion cards ("Field 2 crusted after the rain - check
 * emergence"); journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/57-seedbed-plant-population-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Trafficability is shown with a reason before the planting dialog opens.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const environment = office.getByRole('region', {
      name: 'Field environment for F-001',
    });
    await expect(environment).toBeVisible();
    // The trafficable state is shown...
    await expect(environment.getByText('trafficable')).toBeVisible();
    // ...but only an untrafficable field gets a reason line.
    test.fail(
      true,
      'gap: the field board shows a trafficable badge with no reason; the reason is rendered only when the field is already blocked',
    );
    await expect(office.getByText(/trafficability:/i)).toBeVisible();
  });

  test('Seeds per acre and expected plants per acre are shown separately.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The stand card really does publish emerged plants per acre...
    await expect(
      office.getByRole('heading', { name: 'Stand & replant' }),
    ).toBeVisible();
    await expect(office.getByText('Emerged').first()).toBeVisible();
    // ...but no seed rate is shown beside it.
    test.fail(
      true,
      'gap: the stand card shows emerged plants/ac against a target; seeds/ac is never displayed separately',
    );
    await expect(office.getByText(/seeds\/ac/i)).toBeVisible();
  });

  test('A queued planting is never valued as a stand.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Stand & replant' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no queued/active/completed distinction on the stand card and no valuation basis line',
    );
    await expect(office.getByText(/queued for day/i)).toBeVisible();
  });

  test('Plate/meter mismatch and unverified cleanout are surfaced as warnings with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Stand & replant' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no planter setup sheet, so no plate/meter mismatch or cleanout warning with an enabling action exists',
    );
    await expect(office.getByText(/plate/i)).toBeVisible();
  });

  test('Replant advice shows the failed-stand verdict and remaining GDD before terminate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The stand card really does publish the replant figures...
    await expect(office.getByText('Crust loss').first()).toBeVisible();
    // ...but no remaining GDD is shown before a terminate action.
    test.fail(
      true,
      'gap: the verdict is shown but the remaining GDD and the terminate-then-replant path are not',
    );
    await expect(office.getByText(/remaining GDD|GDD remaining/i)).toBeVisible();
  });

  test('The planting preview names the machine and operator, or states the pass will queue and when it can run.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the field desk has no planting preview naming a machine and operator or a queue day',
    );
    await expect(
      office.getByRole('region', { name: 'Planting preview' }),
    ).toBeVisible();
  });

  test('The plant form uses pickers for field, machine and operator, and bounded steppers for population, depth and downforce with their units.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no plant form is reachable from the desk; population, depth and downforce steppers do not exist',
    );
    await expect(
      office.getByRole('spinbutton', { name: /downforce/i }),
    ).toBeVisible();
  });

  test('Seeds per acre and expected plants per acre appear together in the preview and in the stand receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Stand & replant' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no stand receipt shows a seed rate beside the emerged plant count',
    );
    await expect(office.getByRole('region', { name: 'Stand receipt' })).toBeVisible();
  });

  test('A blocked pass writes its reason on the Plant control, and the control offers the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no Plant control on the field desk carrying a blocked reason or an enabling action',
    );
    await expect(
      office.getByRole('button', { name: /plant/i }).first(),
    ).toHaveAttribute('title', /too wet|mismatch|cleanout/i);
  });

  test('At 360 px the setup sheet has no horizontal overflow and every control meets 44 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no planter setup sheet, so there are no steppers to measure at 44 px',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('spinbutton', { name: /depth/i }),
    ).toBeVisible();
  });

  test('The emergence monitor labels its band as an estimate until a count lands, and axe reports no serious or critical violation on the dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Stand & replant' }),
    ).toBeVisible();
    // Before emergence the card says "not reported" but never labels a band
    // as an estimate.
    await expect(office.getByText('Emerged').first()).toBeVisible();
    test.fail(
      true,
      'gap: the stand card prints "not reported" for a missing emergence count; there is no estimate-labelled emergence band',
    );
    await expect(
      office.getByRole('region', { name: 'Emergence monitor' }),
    ).toBeVisible();
  });
});
