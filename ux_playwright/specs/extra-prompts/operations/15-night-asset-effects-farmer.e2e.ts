import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noEngineIds } from '../../../support/probes.ts';

/**
 * Night-asset-effects farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Asset rack - cards for each automation
 * asset with a power badge, a service badge, a condition bar and its night
 * profile - and the Night brief entries that report what each asset did.
 *
 * Analysis (Partially supported): installed automation cards show condition,
 * service due, rated load, last-run outcome and labour saved, and the power
 * panel explains grid/backup state and which assets are paused by power, but
 * the cards lack explicit power/service badges with reasons, a per-asset Night
 * line with effect and wear, wear history and a service-ready preview.
 */
const prompt = loadPrompt('extra-prompts/operations/15-night-asset-effects-farmer.md');

/** Open the Equipment desk and return the office dialog. */
async function equipmentDesk(page: import('@playwright/test').Page) {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText(/Nightly farm log/)).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An unpowered asset applies no night effect.', async ({ page }) => {
    const office = await equipmentDesk(page);
    // The farm-wide utility state is explained on the same desk.
    await expect(office.getByText('Power & backup')).toBeVisible();
    test.fail(
      true,
      'gap: the asset card shows a power kW figure but no power on/off state or reason, and the last-night line never says "no power - no effect, no wear"',
    );
    await expect(office.getByText(/No power - no effect/)).toBeVisible();
  });

  test('An unserviced asset is ineligible until serviced.', async ({ page }) => {
    const office = await equipmentDesk(page);
    await expect(office.getByText('Power & backup')).toBeVisible();
    test.fail(
      true,
      'gap: a binary "Service due" / "Worn out" badge exists only once due, but eligibility is not stated and no night brief marks the asset as not run for lapsed service',
    );
    await expect(office.getByText(/ineligible until serviced/i)).toBeVisible();
  });

  test('Each asset applies its effect exactly once per night.', async ({
    page,
  }) => {
    const office = await equipmentDesk(page);
    await expect(office.getByText('Power & backup')).toBeVisible();
    test.fail(
      true,
      'gap: the last-night automation line reports ran/did not run per rule but no per-night effect count, so a double application cannot be ruled out',
    );
    await expect(office.getByText(/1 effect/i).first()).toBeVisible();
  });

  test('Wear is charged exactly once per night, and the history shows one line per night.', async ({
    page,
  }) => {
    const office = await equipmentDesk(page);
    await expect(office.getByText('Power & backup')).toBeVisible();
    test.fail(
      true,
      'gap: only a current condition percentage is shown; no per-night wear history exists, and the recap says no condition history is projected',
    );
    await expect(office.getByRole('region', { name: /Wear history/ })).toBeVisible();
  });

  test('Power status, service state and the single wear charge are inspectable each night.', async ({
    page,
  }) => {
    const office = await equipmentDesk(page);
    await expect(office.getByText('Power & backup')).toBeVisible();
    test.fail(
      true,
      'gap: the card publishes a condition gauge, a service badge and last-run text, but no power status word and no wear charge for the night',
    );
    await expect(office.getByText('Powered', { exact: true })).toBeVisible();
  });

  test('No raw asset id, profile key or JSON appears on a player surface; the asset reads by its name, and its profile in plain words.', async ({
    page,
  }) => {
    const office = await equipmentDesk(page);
    test.fail(
      true,
      'gap: automation asset cards print the raw asset id in monospace, and the last-night line prints the raw rule id, instead of the asset name only',
    );
    const monospace = await office
      .locator('.font-mono')
      .evaluateAll((nodes) =>
        nodes.map((node) => (node.textContent ?? '').trim()).filter(Boolean),
      );
    expect(monospace, 'no raw engine id on the card face').toEqual([]);
    await noEngineIds(page);
  });

  test('Condition is a percentage with a unit and a text value, and power and service each have their own word and reason.', async ({
    page,
  }) => {
    const office = await equipmentDesk(page);
    await expect(office.getByText('Power & backup')).toBeVisible();
    test.fail(
      true,
      'gap: condition is a gauge percentage with no word, service is a badge without a reason, and power is only a kW figure',
    );
    await expect(office.getByText(/Service in \d+ nights/)).toBeVisible();
    await expect(office.getByText(/No power - grid down/)).toBeVisible();
  });

  test("Service previews its cost and first eligible night, and the Night brief line is the receipt for each night's effect and wear.", async ({
    page,
  }) => {
    const office = await equipmentDesk(page);
    await expect(office.getByText('Power & backup')).toBeVisible();
    test.fail(
      true,
      'gap: the Service button names a cost but not the first eligible night, and the Night brief has no per-asset effect-and-wear receipt line',
    );
    await expect(office.getByText(/eligible (tonight|on day)/i).first()).toBeVisible();
  });

  test('A test names the once-per-night rule: one night produces one effect and one wear line, and a repeated log read does not charge again.', async ({
    page,
  }) => {
    const office = await equipmentDesk(page);
    await expect(office.getByText('Power & backup')).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-night wear ledger, so a repeated log read cannot be shown to leave the charge unchanged',
    );
    await expect(office.getByText(/already charged tonight/i)).toBeVisible();
  });
});
