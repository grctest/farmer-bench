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
 * Consequence audit: barley - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk barley field page (stage,
 * heading, protein, moisture), the N plan card with the protein projection, the
 * heading Fusarium card, the germination card in storage, the malting-versus-
 * feed sale gate, and the straw panel.
 *
 * Analysis (Partially supported): the sale lot already shows protein, test
 * weight and moisture, and the harvest gauge applies barley's 15% severe gate,
 * but protein is shown with no malting band, germination and the wet-heading
 * window are invisible, there is no N plan card, no malting-versus-feed gate
 * and no straw panel, so the premium can be lost without the player seeing
 * where.
 *
 * Results (prompt_results/consequences/crops/11-barley): overall Partially
 * functional; gates 1-2 and 5-9 supported (3, 4, 7 and 10 partial); findings
 * 1 high, 4 medium, 1 low - pre-plant N is never recorded for the barley
 * protein program (BG-1), stored germination decay is not enforced for
 * malting/feed lots (BG-3) and a preceding cereal adds no Fusarium inoculum
 * (BG-4).
 */
const prompt = loadPrompt('consequences/crops/11-barley.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The protein meter shows the malting band and flags a disagreement between source and plan bands.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Barley (spring type)').first()).toBeVisible();
    test.fail(
      true,
      'gap: BG-1 - protein is a bare lot value with no malting band drawn: the 9-12.5% band and the DON threshold live only in engine code, there is no source-versus-plan band comparison, and pre-plant N is never recorded for the protein program.',
    );
    await expect(office.getByText(/malting band|9-12\.5/).first()).toBeVisible();
    // Engine band: 9-12.5% protein; a DON reject threshold sits beside it.
    await expect(office.getByText(/DON/).first()).toBeVisible();
    await expect(office.getByText(/plan band/i)).toBeVisible();
  });

  test('Excess nitrogen visibly raises protein and lowers malting eligibility.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('NITROGEN PLANNER')).toBeVisible();
    test.fail(
      true,
      'gap: BG-1 - the N planner shows soil N, MRTN and credits but never projects protein, and no malting-eligibility readout reacts to N; the planner footnote points at a barley field read that is never projected.',
    );
    await expect(office.getByText(/protein projection/i)).toBeVisible();
    await expect(office.getByText(/malting eligibility/i)).toBeVisible();
  });

  test('DON and germination gates apply at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: BG-3 - germination is not in the storage projection and DON has no "not tested" state, so neither gate can be shown at any outlet; stored germination decay is not enforced for malting/feed lots.',
    );
    await expect(office.getByText(/germination/i).first()).toBeVisible();
    await expect(office.getByText(/not tested/i).first()).toBeVisible();
  });

  test('A feed lot can never be paid at the malting price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 8 (supported) enforces the malting/feed refusal matrix in the engine, but there is no malting-versus-feed outlet row, so the two prices are never compared in the desk.',
    );
    await expect(office.getByText(/feed price/i).first()).toBeVisible();
    await expect(office.getByText(/malting price/i).first()).toBeVisible();
  });

  test('The wet-bin and straw outcomes settle once each.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: the straw lot is unreachable in Guided Farm - the engine straw-fate action exists but the curated catalog has no straw entry, and no settlement is shown; BG-2 has the mulch-bonus advisory and settlement disagreeing on the gating crop.',
    );
    await expect(office.getByText(/straw ticket/i)).toBeVisible();
  });

  test("Split N is bounded to the plan's rate, labelled lb/ac and defaulted to the remaining plan.", async ({
    page,
  }) => {
    await startFarm(page);
    await page.locator('button[data-game-action="fertilize"]').first().click();
    const action = page.getByRole('dialog').last();
    await expect(action.getByRole('heading', { name: 'Fertilize a field' })).toBeVisible();
    await expect(action.getByText(/lb\/ac/).first()).toBeVisible();
    test.fail(
      true,
      "gap: BG-1 - there is no split-N control bounded to the plan's remaining rate with that rate as the default; the generic rate field is unbounded by any plan.",
    );
    await expect(action.getByText(/split/i).first()).toBeVisible();
    await expect(action.getByText(/remaining/i).first()).toBeVisible();
  });

  test('The malting outlet is disabled with the failing gate in text, and feed remains selectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: the engine gate is supported, but the sale gate has no malting row at all, so it can neither be disabled with a reason nor leave feed selectable.',
    );
    const outlet = office.getByRole('combobox', { name: /outlet/i });
    await expect(outlet).toBeVisible();
    await outlet.click();
    await expect(
      office.getByRole('option', { name: /malting/i }),
    ).toBeDisabled();
    await expect(office.getByRole('option', { name: /feed/i })).toBeEnabled();
  });

  test('The protein projection is labelled an estimate and replaced by the measured reading after the test.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: there is no protein projection and no test action (the tool registry has none), so no estimate can be labelled or replaced by a measured reading.',
    );
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
    await expect(office.getByText(/measured/i).first()).toBeVisible();
  });

  test('The sale receipt shows protein, moisture, germination and DON on one screen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: no sale receipt on the desk carries protein, moisture, germination and DON together; the action receipt is cents-only.',
    );
    await expect(office.getByText(/germination/i).first()).toBeVisible();
    await expect(office.getByText(/DON/).first()).toBeVisible();
  });

  test('The sale gate is 360 px overflow-free and axe serious/critical clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no barley sale gate dialog on the Crops desk to open.',
    );
    await expect(page.getByRole('region', { name: /sale gate/i })).toBeVisible();
  });
});
