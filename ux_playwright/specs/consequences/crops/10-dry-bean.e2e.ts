import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: dry bean - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk dry-bean field page (stage,
 * pods, moisture, disease), the pod-shatter deadline card, the harvest-moisture
 * card with the 22% severe gate, the dryer control panel with the 35 °C limit,
 * the bin heat page and the buyer gate.
 *
 * Analysis (Partially supported): the harvest readiness gauge already shows the
 * 22% severe-moisture gate and the bin strip shows heating and holding windows,
 * but the shatter deadline, the 35 °C drying-air ceiling, the heat-damage
 * receipt and the Sclerotinia predecessor never reach a screen, and the sale
 * gate has no splits, foreign-material or DON row.
 *
 * Results (prompt_results/consequences/crops/10-dry-bean): overall Not
 * functional for the storage/drying half, partially functional overall; gate 9
 * functional for the paths that exist, every other gate partial; findings
 * 1 critical, 2 high, 2 medium, 1 low - pound dry-bean lots cannot enter bins,
 * dryers or hauls (DB1), pod shatter ignores acres and is absent from zoned
 * settlement (DB2) and the unharvested carryover marker is unreachable (DB3).
 */
const prompt = loadPrompt('consequences/crops/10-dry-bean.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The shatter deadline is visible before pod set finishes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: DB2 - the shatter deadline is absent: the harvest window is an unread catalog field, the generic work-window primitive is only rendered by the Perennial desk, and the shatter curve ignores acres and is absent from zoned settlement',
    );
    await expect(office.getByText(/shatter/i).first()).toBeVisible();
    await expect(office.getByText(/deadline/i).first()).toBeVisible();
  });

  test('The 22% severe-moisture gate is shown at harvest.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    await expect(office.getByText('Not ready')).toBeVisible();
    test.fail(
      true,
      'gap: DB1 - the gate is repeated by harvestReadiness only when a moisture reading exists; on the field page it is not shown with the cost of waiting or a harvest-now action, and a pound dry-bean lot cannot enter a bin, dryer or haul',
    );
    await expect(office.getByText(/22%/)).toBeVisible();
  });

  test("The dryer's 35 °C limit is enforced and heat damage is itemised.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: DB1 - the 35 °C ceiling and the stamped heat-damage share exist on the lot but are dropped before the player sees them; no dryer panel or receipt itemises heat damage, and pound dry-bean lots are refused by the dryer',
    );
    await expect(office.getByText(/35 °C/).first()).toBeVisible();
    await expect(office.getByText(/heat damage/i).first()).toBeVisible();
  });

  test('Sclerotinia pressure from the sunflower predecessor is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 4 (Partially functional) propagates Sclerotinia between sunflower and dry bean through the shared host group, but the rotation hint names only a generic previous crop - the sunflower host chain and its pressure band are never shown before harvest',
    );
    await expect(office.getByText(/Sclerotinia/).first()).toBeVisible();
    await expect(office.getByText(/sunflower/i).first()).toBeVisible();
  });

  test('Every outlet consumes the same moisture, splits, foreign-material and DON truth.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: DB5 and Gate 8 (Partially functional) - splits and foreign material are settlement inputs with no player-facing row, the mycotoxin index renders only above zero so an untested DON is indistinguishable from a clean one, and a signed specialty contract does not count at harvest',
    );
    await expect(office.getByText(/splits/i).first()).toBeVisible();
    await expect(office.getByText(/foreign material/i).first()).toBeVisible();
    await expect(office.getByText(/DON/).first()).toBeVisible();
  });

  test('The dryer temperature is bounded at 35 °C, unit-labelled, defaulted, and its heat-damage risk updates live.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: DB1 - there is no dryer control on the desk; the curated dry-grain action exposes only target moisture, the engine ignores dryingTempC, and a pound dry-bean lot cannot enter the dryer at all.',
    );
    const dial = office.getByRole('spinbutton', { name: /dryer.*temperature/i });
    await expect(dial).toBeVisible();
    await expect(dial).toHaveAttribute('max', '35');
    await expect(office.getByText(/heat-damage risk/i)).toBeVisible();
  });

  test('Review is blocked with a local message above 35 °C rather than silently clamping the value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: DB1 - no dryer temperature input exists, so neither a local blocking message nor a silent clamp can be observed.',
    );
    await expect(office.getByText(/above 35 °C/i)).toBeVisible();
  });

  test('An untested DON value reads "not tested", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: the mycotoxin index renders only when it is above zero, so "not tested" and "tested clean" look identical and an untested value can read as zero.',
    );
    await expect(office.getByText(/not tested/i).first()).toBeVisible();
  });

  test('The dryer receipt shows final moisture, shrink and heat damage together.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: DB1 - no drying receipt exists on the desk, and the action receipt shows only cents fields - final moisture, shrink and heat damage never appear together.',
    );
    await expect(office.getByText(/final moisture/i)).toBeVisible();
    await expect(office.getByText(/shrink/i).first()).toBeVisible();
    await expect(office.getByText(/heat damage/i).first()).toBeVisible();
  });

  test('The dryer panel at 360 px has no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: DB1 - there is no dryer panel or dryer dialog to open on the Crops desk.',
    );
    await expect(page.getByRole('region', { name: /dryer/i })).toBeVisible();
  });
});
