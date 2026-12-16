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
 *
 * Results (prompt_results/agent-extra-readiness/operations/night-asset-effects-farmer):
 * the power and service gates and the once-per-night effect and wear are
 * verified in source - the Night pass executes each bound asset at most once
 * (wornAssets), gates on powerAvailable/backup load and charges exactly one
 * condition point through useAutomationAsset; findings 4 low - the backup kW
 * readout ignores the generator infrastructure factor (F1), a redundant power
 * condition (F2), notice-only effects still wear the asset (F3) and wear is
 * flat with an optimistic deadline and no history (F4).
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
      'gap: the asset card shows a power kW figure but no power on/off state or reason, and the last-night line never says "no power - no effect, no wear"; the engine gate is powerAvailable, but F1 (Low) lets get_automation_status report backupCapacityKw above what that gate allows when generator infrastructure has failed',
    );
    await expect(office.getByText(/No power - no effect/)).toBeVisible();
  });

  test('An unserviced asset is ineligible until serviced.', async ({ page }) => {
    const office = await equipmentDesk(page);
    await expect(office.getByText('Power & backup')).toBeVisible();
    test.fail(
      true,
      'gap: a binary "Service due" / "Worn out" badge exists only once due, but eligibility is not stated and no night brief marks the asset as not run for lapsed service; worn-out assets are excluded from rule resolution in the engine, and F4 (Low) notes serviceDueDay assumes one night of work per day and can be too late for an idle asset',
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
      'gap: the last-night automation line reports ran/did not run per rule but no per-night effect count, so a double application cannot be ruled out; in the engine each bound asset executes at most once per Night (wornAssets), which the brief never states',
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
      'gap: only a current condition percentage is shown; no per-night wear history exists, and the recap says no condition history is projected. useAutomationAsset subtracts exactly one point per executed asset, but F3 (Low) also charges wear for notice-only effects and F4 (Low) keeps no multi-night log to audit a charge',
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
      'gap: the card publishes a condition gauge, a service badge and last-run text, but no power status word and no wear charge for the night; power and service are readable only through get_automation_status/get_power_status, not on the card',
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
      'gap: condition is a gauge percentage with no word, service is a badge without a reason, and power is only a kW figure; F4 (Low): the profile has no wear rate and the service deadline is a worst-case guess',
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
      'gap: the Service button names a cost but not the first eligible night, and the Night brief has no per-asset effect-and-wear receipt line; the engine has the service gate and the wear charge, but the UI does not report them as a per-night receipt',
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
      'gap: there is no per-night wear ledger, so a repeated log read cannot be shown to leave the charge unchanged; the engine guarantee is one wear point per executed asset per Night, but F3 (Low) charges notice-only effects too and F4 keeps only the latest night',
    );
    await expect(office.getByText(/already charged tonight/i)).toBeVisible();
  });
});
