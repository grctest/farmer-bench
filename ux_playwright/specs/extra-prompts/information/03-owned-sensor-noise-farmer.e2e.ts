import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Owned-sensor-noise farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Shop's equipment shelf, the irrigation
 * advice row on the field card, the reading detail drawer and the balance
 * sheet's "Sensor capital" line.
 *
 * Analysis (Partially supported): Installed sensors show a noise multiplier,
 * coverage and expiry on the field card and in the Info desk, but there is no
 * sensor shelf in the shop, no "noise now -> noise owned" comparison, no
 * traceable advice change and no sensor-capital line, and the buy form is a
 * generic tool form with an optional field.
 */
const prompt = loadPrompt('extra-prompts/information/03-owned-sensor-noise-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every reading shows its source sensor, confidence band and age.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('My sensors')).toBeVisible();
    await expect(
      office.getByText(/No sensors installed|Last read/).first(),
      'the rack publishes a reading or says there is none',
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sensor table publishes field, kind, status, last read and life left, but no confidence band or reading age, and no reading detail drawer exists',
    );
    await expect(office.getByText(/confidence band/i).first()).toBeVisible();
  });

  test("An owned sensor's narrower band is visible on the field card and the rack.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Coverage matrix')).toBeVisible();
    test.fail(
      true,
      'gap: the coverage matrix lists covering sensor kinds per field, but no reading band is drawn on the field card or the rack, and no default-versus-owned noise band is published',
    );
    await expect(office.getByText(/noise now .*owned/i).first()).toBeVisible();
  });

  test('The purchase appears in the capital line at settlement, not as a pure loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const money = page.getByRole('dialog', { name: 'Farm office' });
    await expect(money.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: NAV includes sensor capital, but the NAV breakdown has no sensor bucket and the Info desk\'s "Sensor residual in NAV" line never renders',
    );
    await expect(money.getByText(/Sensor capital/i)).toBeVisible();
  });

  test('If the sensor does not change the advice, the game says so instead of implying it did.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('My sensors')).toBeVisible();
    test.fail(
      true,
      'gap: no irrigation advice row carries a "based on sensor reading" tag or an "advice unchanged" note, so the game cannot say whether the sensor changed the advice',
    );
    await expect(
      office.getByText(/advice unchanged|based on sensor reading/i).first(),
    ).toBeVisible();
  });

  test('No sensor id, field id or raw tool name appears in the shop, rack or receipt; sensors are picked by name and coverage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    const card = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'My sensors' })
      .first();
    await expect(card.getByText('Coverage matrix')).toBeVisible();
    test.fail(
      true,
      'gap: the installed-sensors table prints the raw sensor id in monospace and the coverage matrix prints raw field ids; there is no sensor card picker by name and coverage',
    );
    await expect(card.locator('.font-mono')).toHaveCount(0);
    await expect(
      card.getByRole('table', { name: /sensor catalogue/i }),
      'the shed sells sensors as named cards',
    ).toBeVisible();
  });

  test('The price is unit-labelled and the noise band is display-only; the buy preview shows price, cash after and capital effect before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(
      office.getByText(/No sensors installed|Installed devices/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no sensor buy dialog is reachable from the shelf, so there is no price tag, noise-band readout or preview of price, cash after and capital effect',
    );
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('The receipt repeats the settled price and the capital line change, and the rack shows the sensor afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('My sensors')).toBeVisible();
    test.fail(
      true,
      'gap: no sensor purchase receipt exists in the desk, and the rack has no capital-line before/after to repeat',
    );
    await expect(office.getByText(/capital line .*before.*after/i).first()).toBeVisible();
  });

  test('An unaffordable or overlapping sensor is visible with its reason rather than silently missing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('My sensors')).toBeVisible();
    test.fail(
      true,
      'gap: the shelf shows no sensor catalogue at all, so an unaffordable or overlapping sensor cannot stay visible with a shortfall or "owned - covers field" reason',
    );
    await expect(office.getByText(/shortfall|already own .*covers/i).first()).toBeVisible();
  });

  test('At 360 px the shelf and dialog have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    test.fail(
      true,
      'gap: Farm office buttons are 26-32 px tall, below the 44 px target, and no sensor buy dialog exists to open',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const shortTargets = await page
      .getByRole('dialog', { name: 'Farm office' })
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => button.getBoundingClientRect().height < 44)
          .map((button) => (button.textContent ?? '').trim().slice(0, 40)),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
  });
});
