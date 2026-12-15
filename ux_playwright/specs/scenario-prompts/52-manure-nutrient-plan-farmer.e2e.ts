import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Manure and nutrient-plan farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Manure desk with a Storage card, an MMP
 * (manure management plan) card, an Application map, a Compost pile card and a
 * Deadlines strip; suggestion cards ("Annual MMP update due in 12 days");
 * journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/52-manure-nutrient-plan-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Storage shows fill, inflow and days to full, and an overflow warning before the charge.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tabpanel', { name: 'Storage' }),
    ).toBeVisible();
    // With no facility registered the panel says so honestly...
    await expect(
      office.getByText(/No storage registered/i),
    ).toBeVisible();
    // ...but there is no fill, inflow, days-to-full or overflow warning.
    test.fail(
      true,
      'gap: no storage facility exists at the start and the Storage panel shows no fill, inflow, days-to-full or overflow warning row at all',
    );
    await expect(office.getByText(/days to full/i)).toBeVisible();
  });

  test('The MMP card separates mandatory filing from the synthetic N-plan readout and states it is simulation-only.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Compliance' }).click();
    // The compliance panel really does publish MMP filing state and fees...
    await expect(office.getByText(/MMP (not )?filed/)).toBeVisible();
    await expect(office.getByText('Initial filing fee')).toBeVisible();
    // ...but nothing separates it from the synthetic N-plan readout or says
    // the plan is simulation-only.
    test.fail(
      true,
      'gap: the MMP status lives in the Compliance tab with no side-by-side synthetic N-plan card and no "simulation only" statement',
    );
    await expect(office.getByText(/simulation only/i)).toBeVisible();
  });

  test('Every spread checks setback and winter rules and states clearly when it is a violation rather than a block.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided spread' }).click();
    await office.getByRole('button', { name: 'Review' }).click();
    // The wizard really does render the pre-commit gates...
    await expect(office.getByText('Pre-commit gates')).toBeVisible();
    await expect(office.getByText(/Winter status:/)).toBeVisible();
    // ...but the setback check only runs on distances the player types, and
    // there is no required-versus-available comparison.
    test.fail(
      true,
      'gap: the spread wizard asks the player to type setback distances and has no required-versus-available setback check; the winter rule is a single status line',
    );
    await expect(
      office.getByText(/setback required/i),
    ).toBeVisible();
  });

  test('Nutrients delivered are shown gross and available, in kg and lb.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided spread' }).click();
    await office.getByRole('button', { name: 'Review' }).click();
    // The amount is entered in tonnes and the wizard says 1 t = 1,000 kg...
    await expect(office.getByText(/1 t = 1,000 kg/)).toBeVisible();
    test.fail(
      true,
      'gap: no nutrient delivery readout is shown in the wizard step, and no gross-versus-available split in kg and lb exists',
    );
    await expect(office.getByText(/available N/i)).toBeVisible();
  });

  test('Compost can only be applied when cured, through the soil-amendment path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Compost' }).click();
    await expect(
      office.getByRole('tabpanel', { name: 'Compost' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with no windrow there is no curing state and no apply-only-when-cured control routed through the soil-amendment path',
    );
    await expect(office.getByText(/ready to apply/i)).toBeVisible();
  });

  test('Late penalties show their percentage and cap in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Compliance' }).click();
    // The panel does show a late-penalty money line...
    await expect(office.getByText('Late penalty')).toBeVisible();
    // ...but never the percentage and cap in words.
    test.fail(
      true,
      'gap: the late penalty is a dollar amount only - the percentage and the cap are never stated',
    );
    await expect(office.getByText(/% (of|up to)|capped at/i)).toBeVisible();
  });

  test('Fields, facilities and herds are pickers; no raw id or tool name appears on the Manure desk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tabpanel', { name: 'Storage' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no field/facility/herd picker on the desk - records are addressed by raw engine ids, and the storage form asks for a facility id',
    );
    await expect(
      office.getByRole('combobox', { name: /facility/i }),
    ).toBeVisible();
  });

  test('Manure kg is bounded by stock and field need with a lb converter, and defaults to the recommended rate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided spread' }).click();
    await office.getByRole('button', { name: 'Review' }).click();
    // The amount is a bounded tonnes input (1-500)...
    const amount = office.getByRole('spinbutton', { name: 'Amount in tonnes' });
    await expect(amount).toBeVisible();
    await expect(amount).toHaveAttribute('max', '500');
    test.fail(
      true,
      'gap: the amount is bounded 1-500 t but is not bounded by stock or field need, has no lb converter and defaults to a flat 10 t rather than the recommended rate',
    );
    await expect(
      office.getByRole('spinbutton', { name: /pounds|lb/i }),
    ).toBeVisible();
  });

  test('The spread preview shows setback required versus available, winter-rule status and the violation banner before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided spread' }).click();
    await office.getByRole('button', { name: 'Review' }).click();
    // The winter status really is previewed before confirm...
    await expect(office.getByText(/Winter status:/)).toBeVisible();
    // ...but setbacks are typed by the player and no violation banner exists
    // until the plan is already blocked.
    test.fail(
      true,
      'gap: the preview has no setback required-versus-available pair and no violation banner; winter is one status line',
    );
    await expect(
      office.getByText(/setback.*(required|available)/i),
    ).toBeVisible();
  });

  test('Nutrients are shown gross and available with units, and the storage and field deltas appear on the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tabpanel', { name: 'Storage' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no spread receipt with gross/available nutrients or storage and field deltas',
    );
    await expect(
      office.getByRole('region', { name: 'Application receipt' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the winter-spread violation record.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no winter-spread violation record is ever written or shown, so no test can name it',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/violation/i),
    ).toBeVisible();
  });
});
