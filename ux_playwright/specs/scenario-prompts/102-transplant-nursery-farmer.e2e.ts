import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Plug-and-transplant nursery farmer (plug as the product) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): a Nursery card on the farmstead map; a Bench
 * screen with Tray, Ready, Windows and Season tabs; transplant alerts in the
 * inbox; the field stand card with a replant action; the weather strip;
 * suggestion cards.
 *
 * Analysis (Partially supported): the Nursery card already shows bounded
 * batches with a ready window, a night-cold establishment estimate, a frost
 * gate and a stand reconciliation, but there is no Bench screen or Nursery map
 * tile, the plant-out batch field is not fed from the tray list, there is no
 * discard path or two-cycle economics, and the hand-off receipt is the generic
 * action receipt.
 *
 * Results (prompt_results/agent-readiness-v6/transplant-nursery-farmer):
 * partially functional; findings 0 critical, 0 high, 0 medium, 1 low - batches
 * are bounded and uniquely sequenced, the hand-off creates a real planting
 * work order and F102-01 is resolved (batch health is tracked and banked), but
 * F102-02 lets a zero-health batch be planted into a fully paid work order.
 */
const prompt = loadPrompt('scenario-prompts/102-transplant-nursery-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every batch shows a unique id, a cell cap, a ready date and an expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/No nursery batches raised yet|No batches in the nursery/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the batch card has no per-tray cell cap and no sown date (not in TransplantBatchState), so the id, cap, ready date and expiry cannot be read together',
    );
    await expect(office.getByText(/ready date/i)).toBeVisible();
    await expect(office.getByText(/expiry|expires/i)).toBeVisible();
  });

  test('Plant-out consumes exactly one batch into a planting work order and never silently plants direct seed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the plant form is the generic action form - no plant-out dialog names the batch and the planting work order before consuming it, and the replant verb next to a thin stand is the direct-seed plant action; the engine hand-off itself is live through createPlantingWorkOrder and an abandoned planting restores the batch',
    );
    await expect(office.getByText(/work order/i).first()).toBeVisible();
  });

  test('Readiness and expiry alerts name the next enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: engine alerts do list severity, message and "next step <tool>", but the tool name is printed raw and there is no button that opens it - and no suggestion card points at a ready or expiring batch',
    );
    await expect(office.getByText(/plant it or lose it|plant out/i)).toBeVisible();
  });

  test('A missed window leaves the tray and the field intact with a recovery action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: an expired batch stays with a "Window closed" chip but there is no discard path and no recovery action, so the closed window is a dead end',
    );
    await expect(office.getByText(/window is closed/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /discard/i })).toBeVisible();
  });

  test("A weather event's effect on the stand is attributed in the journal, and no batch-health value is invented if the engine does not publish one.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: journal lines carry no field-stand attribution for a weather event, and the card does not show the batch health the engine tracks (F102-01 resolved: healthPct is advanced at Night and banked at planting)',
    );
    await expect(office.getByText(/batch health|health \d+/i)).toBeVisible();
  });

  test('The establishment bonus shown is the settled, capped value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the establishment gauge is an estimate that is never repeated as a settled credit at planting - the receipt shows money lines only',
    );
    await expect(office.getByText(/capped/i)).toBeVisible();
  });

  test('The two-cycle comparison separates plug cost, labour and lost batches from sale net.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no Season tab and no plug cost, labour or lost-batch comparison anywhere in the dashboard',
    );
    await expect(office.getByText(/plug cost/i)).toBeVisible();
  });

  test('No raw tool name, JSON or internal id on the Bench or the plant-out dialog; the batch handle is T-14 and matches the tray card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the alert list prints raise_transplants / plant_transplants-style tool names as "next step", and no T-14 handle binds the tray card to the plant form',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/\bT-\d+\b/)).toBeVisible();
  });

  test('Every number is bounded, unit-labelled and defaulted: cells 1..cap, planting date today, days to ready and expiry, $/tray and plants per acre.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no bounded cells field, planting-date default, days-to-ready/expiry pair, $/tray or plants-per-acre readout is rendered',
    );
    await expect(office.getByText(/of \d+ cells/)).toBeVisible();
  });

  test('The deal is visible before commitment: batch, field, work-order resources, capped bonus and forecast band before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the plant-out preview is the generic dry-run and receipt - it does not restate the batch, field, work-order resources, capped bonus and forecast band before Confirm',
    );
    await expect(office.getByText(/forecast band/i)).toBeVisible();
  });

  test('Planting ends in an in-dialog receipt, and 360 px has no horizontal overflow with axe serious/critical clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: planting hands off to the generic action dialog, so there is no in-dialog planting receipt to check',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/batch consumed/i)).toBeVisible();
  });

  test('A test names the behaviour: a ready batch is consumed exactly once and an empty tray never falls back to direct seed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no ready-batch consumption state and no empty-tray refusal that rules out direct seed are rendered; F102-02 shows a zero-health batch is still consumed into a fully paid work order',
    );
    await expect(office.getByText(/no tray batch selected/i)).toBeVisible();
  });
});
