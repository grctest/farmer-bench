import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Intercrop-grazing farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Fields card and a Companion Layer panel on
 * the field map; a field ribbon showing companion, forage, rest and
 * termination readiness; a Herd card with feed reserves; suggestion cards
 * ("Clover is ready to graze - residual is 9 cm"); journal lines and inbox
 * results.
 */
const prompt = loadPrompt('scenario-prompts/60-intercrop-grazing-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Only one companion is active per field, and the second plant is refused with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no companion crop exists and there is no plant control that could refuse a second one with a reason',
    );
    await expect(
      office.getByText(/already has an active companion/i),
    ).toBeVisible();
  });

  test('Grazing requires an existing ruminant herd and shows residual, rest and labor before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no grazing dialog showing residual, rest and labour, and no ruminant herd filter',
    );
    await expect(office.getByRole('region', { name: 'Grazing dialog' })).toBeVisible();
  });

  test('A paddock below its rest requirement warns before grazing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no paddock rest state or pre-graze warning exists on the field desk',
    );
    await expect(office.getByText(/rest requirement|has rested \d+ of/i)).toBeVisible();
  });

  test('The N credit and residue are estimated before termination and settled after it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no termination preview exists, so the N credit and residue are neither estimated nor settled',
    );
    await expect(office.getByText(/estimated N credit/i)).toBeVisible();
  });

  test('The field shows which path consumed the N credit - companion or standard cover.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no N-credit path label exists - the companion interplay is not shown at all',
    );
    await expect(office.getByText(/companion or standard/i)).toBeVisible();
  });

  test('Herd reserve changes from grazing are separated from purchased feed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no herd reserve card exists on the field desk, so grazed feed and purchased feed are not separated',
    );
    await expect(office.getByText(/purchased feed/i)).toBeVisible();
  });

  test('Termination is one-time and year-boundary safe.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no termination action or record, so one-time and year-boundary behaviour is untestable',
    );
    await expect(office.getByText(/already terminated/i)).toBeVisible();
  });

  test('An unavailable termination states its reason and next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no termination control exists to be unavailable or to explain why',
    );
    await expect(office.getByText(/eligibility date/i)).toBeVisible();
  });

  test('Grazing days are a bounded whole-number stepper (1-30) with the forage floor and rest shown next to it; the herd is a picker of ruminants with a reason on each excluded herd.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no grazing form - no 1-30 day stepper, no forage floor or rest beside it, and no ruminant herd picker with exclusion reasons',
    );
    await expect(office.getByRole('spinbutton', { name: /days/i })).toBeVisible();
  });

  test('The grazing dialog keeps its receipt - days, kg credited, N returned, cost - until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no grazing occurs and no receipt keeps days, kg credited, N returned or cost',
    );
    await expect(office.getByRole('region', { name: 'Grazing receipt' })).toBeVisible();
  });

  test('An unmeasured forage value shows "not measured", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no forage value is shown at all - measured or unmeasured - so the not-measured state does not exist',
    );
    await expect(office.getByText(/forage not measured/i)).toBeVisible();
  });

  test('At 360 px the grazing dialog has no horizontal overflow and the day stepper is a 44 px target.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no grazing dialog to measure at 360 px, and no day stepper to size',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('spinbutton', { name: /days/i }),
    ).toBeVisible();
  });

  test('Axe reports no serious or critical violation on the companion panel or the grazing dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: neither a companion panel nor a grazing dialog is rendered, so only the office dialog can be scanned',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Companion' }),
    ).toBeVisible();
  });
});
