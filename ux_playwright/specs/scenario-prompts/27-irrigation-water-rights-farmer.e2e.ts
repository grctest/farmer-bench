import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Irrigation and water-rights farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Water desk with Rights, Schedule,
 * Precision, Frost & Winter and Season tabs; a field water card; suggestion
 * cards ("Soil water is below the stage target - a 20 mm pass fits your
 * right"); journal lines and inbox notices.
 */
const prompt = loadPrompt('scenario-prompts/27-irrigation-water-rights-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Water status shows rights, wells, annual use, drought-adjusted flow, stage, frost outlook and energy before a pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Water desk' })).toBeVisible();
    await expect(office.getByText('Capacity').first()).toBeVisible();
    await expect(office.getByText('Sources').first()).toBeVisible();
    await expect(office.getByText('Water rights').first()).toBeVisible();
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    await expect(office.getByText('Energy & export').first()).toBeVisible();
    await expect(office.getByText('Irrigation planner').first()).toBeVisible();
    // The pass wizard publishes the stage window before a pass is confirmed.
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    await expect(office.getByText('Irrigation pass')).toBeVisible();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    await expect(office.getByText('Stage window', { exact: true })).toBeVisible();
  });

  test('A right purchase previews the price, annual cap, drought-adjusted flow and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water rights').first()).toBeVisible();
    test.fail(
      true,
      'gap: the rights card reports remaining ML, limit, curtailment and tariff, but the renewal preview never shows the price breakdown, annual cap, drought-adjusted flow and NAV together',
    );
    await expect(office.getByText(/drought-adjusted flow/i)).toBeVisible();
  });

  test('A pass preview shows charged millimetres and delivered millimetres per zone separately.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    await expect(office.getByText('Irrigation pass')).toBeVisible();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    // The preview does publish an estimate of depth, energy and cost.
    await expect(office.getByText('Estimate energy')).toBeVisible();
    test.fail(
      true,
      'gap: the preview shows one estimated depth with litres, energy and cost; charged millimetres and delivered millimetres per zone are never shown as two figures',
    );
    await expect(office.getByText(/charged millimetres|charged mm/i)).toBeVisible();
  });

  test('A pump failure leaves a partial-pass receipt that cannot be double-counted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: a pump failure is a Night event and no partial-pass receipt is shown; the settled receipt has no partial marker and no double-count guard',
    );
    await expect(office.getByText(/partial pass/i)).toBeVisible();
  });

  test('Sensor advice appears as a noisy range with its date, never as hidden moisture.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk already refuses to present sensor advice as truth.
    await expect(
      office.getByText(
        'Sensor advice is an estimate, not truth; walk the field before a large pass.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sensor card shows a confidence gauge and a last-read day at most; advice is never rendered as a range with its freshness date',
    );
    await expect(office.getByText(/noisy range/i)).toBeVisible();
  });

  test('Fertigation rolls back both legs when one cannot be booked.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no paired fertigation order on the desk, so no rollback of both legs is shown when one cannot be booked',
    );
    await expect(office.getByText(/rolled back/i)).toBeVisible();
  });

  test('Frost protection shows the freeze forecast, the armed state and the actual Night outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the frost card shows tonight/forecast temperatures and winterisation rows at most; there is no armed state and no actual Night outcome for a frost-protection run',
    );
    await expect(office.getByText(/armed state/i)).toBeVisible();
  });

  test('Winterisation has a deadline, and a burst pipe has a costed repair.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Frost watch & winterisation').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the frost card reports the winterisation deadline and, when a burst exists, an estimate; on the opening farm no burst repair action is offered and no costed repair can be posted',
    );
    await expect(office.getByText(/costed repair/i)).toBeVisible();
  });

  test('The season reconciles rights, pumping energy, service, frost protection, winterisation and the yield effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no season view reconciling rights, pumping energy, service, frost protection, winterisation and the yield effect',
    );
    await expect(office.getByText(/season view/i)).toBeVisible();
  });

  test('No raw well, right or tool id is shown on the Water desk; ids live only in the rights card disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the rights card and records print raw ids in monospace, with no disclosure or hover title holding them back',
    );
    await plainLanguage(page);
    await expect(office.getByText(/rights card disclosure/i)).toBeVisible();
  });

  test('Millimetres, zone multipliers and winterisation dates are bounded, unit-labelled and defaulted where safe.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    await expect(office.getByText('Irrigation pass')).toBeVisible();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    const depth = office.getByRole('spinbutton', {
      name: 'Irrigation depth in millimetres',
    });
    await expect(depth).toBeVisible();
    await expect(depth).toHaveAttribute('min', '0');
    await expect(depth).toHaveAttribute('max', '100');
    await expect(depth).not.toHaveValue('');
    test.fail(
      true,
      'gap: the pass depth is bounded and defaulted, but there is no per-zone multiplier control and no winterisation date control to bound, label or default',
    );
    await expect(office.getByLabel(/zone multiplier/i)).toBeVisible();
  });

  test('The pass dialog shows remaining right and charged versus delivered figures, and ends on an in-dialog receipt with a repeat action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    await expect(office.getByText('Irrigation pass')).toBeVisible();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    await office.getByRole('button', { name: 'Review', exact: true }).click();
    // The preview does show the water-right line and the energy estimate.
    await expect(
      office.getByText('Water right', { exact: true }).first(),
    ).toBeVisible();
    await expect(office.getByText('Estimate cost')).toBeVisible();
    test.fail(
      true,
      'gap: the preview has no charged-versus-delivered pair and the receipt is not repeatable from the dialog',
    );
    await expect(
      office.getByText(/Schedule another pass/i),
    ).toBeVisible();
  });

  test('The Water desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field water card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: 'Guided irrigation' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no focusable field water card to return to; Escape closes the Farm office instead',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(
      office.getByRole('button', { name: 'Guided irrigation' }),
    ).toBeFocused();
  });

  test('A test names the behaviour: a partial pass receipt keeps both charged and delivered figures and can never be counted twice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Water desk')).toBeVisible();
    test.fail(
      true,
      'gap: no partial-pass receipt exists, so it can neither keep charged and delivered figures nor prove they are counted once',
    );
    await expect(office.getByText(/counted twice|double-count/i)).toBeVisible();
  });
});
