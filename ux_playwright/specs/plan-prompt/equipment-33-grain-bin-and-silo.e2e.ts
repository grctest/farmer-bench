import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Grain bin and silo - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Holdings storage card; Plan-queue chore "Prep
 * the bin"; field/harvest storage choice; Inbox storage alerts; journal;
 * suggestion "Your silo is heating - aerate today".
 *
 * Analysis (Partially supported): the storage desk is one of the richer desks
 * (structure status, fill gauges, prep freshness, lot passports, risk tables,
 * alerts), and the engine enforces prep, aeration, mixing and confined-space
 * entry, but the player-facing fill, aerate and entry flows are still generic
 * argument forms with no capacity bounds, mixing warning or safety checklist.
 *
 * Results (prompt_results/entity-readiness/equipment/grain-bin-and-silo):
 * partially functional - 2 high (GB-04, GB-05), 3 medium (GB-02, GB-03,
 * GB-06), 1 low (GB-07); prep (2,500c, 180 days, 0.6/0.45/1.0), mixing,
 * heating, entry gates, storm damage and repair are wired to the Night pass,
 * but the opening hopper bin is not linked to its failure assets (GB-04) and
 * the silo has no bushel capacity at all (GB-05).
 */
const prompt = loadPrompt('plan-prompt/equipment-33-grain-bin-and-silo.md');

/** Open the Storage desk and wait for its structure list. */
async function storage(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Storage status')).toBeVisible();
  return office;
}

/** Open the first structure's detail inside the Storage desk. */
async function firstStructure(page: Page): Promise<Locator> {
  const office = await storage(page);
  await office
    .getByRole('button', { name: /Inspect structure/ })
    .first()
    .click();
  await expect(
    office.getByRole('region', { name: /Structure detail/ }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can prep, fill, aerate and sell grain without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText(/Structures: \d+/).first()).toBeVisible();
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: the Storage desk lists structures and lots only; there is no guided prep, fill, aerate or sell flow to complete the loop',
    );
    // Engine authority (results stage 1/4): prep is a real timed action -
    // 2,500c and two owner hours, fresh for 180 days.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const prepped = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_storage',
          args: { action: 'prep', structureId: 'grain_bin_hopper' },
        },
      ]);
      expect(prepped.ok, `prep should run: ${prepped.code}`).toBe(true);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        cashBefore - (after.context?.finance?.cashCents ?? 0),
        'prep costs the published 2,500c',
      ).toBe(2500);
    } finally {
      await stopSession(page.request, sessionId);
    }
    await expect(
      office.getByRole('region', { name: 'Bin workflow' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Prep the bin/ }),
    ).toBeVisible();
  });

  test('Capacity, moisture and mixing are checked before grain moves.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    // Capacity and free bushels are published, with the vertical fill meter.
    await expect(office.getByText('Capacity', { exact: true })).toBeVisible();
    await expect(office.getByText('Free', { exact: true })).toBeVisible();
    await expect(office.getByRole('meter', { name: /^Fill / })).toBeVisible();
    test.fail(
      true,
      'gap: no fill or unload dialog checks capacity or moisture, and the two-point mixing warning is absent from the desk (results: mixing spoilage is engine-wired - over 2 points, +0.04/point, cap 0.25 - but never shown)',
    );
    await expect(
      office.getByText(/wetter than the grain already in the bin/i),
    ).toBeVisible();
    await expect(office.getByText(/mixing raises spoilage/i)).toBeVisible();
  });

  test('Prep freshness and its spoilage multipliers are visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    // The prep badge is published as a freshness row.
    await expect(office.getByText('Prep freshness')).toBeVisible();
    test.fail(
      true,
      'gap: prep freshness shows as a per-structure badge only; the spoilage multiplier it drives is never printed (results: GB-06 Medium - the 180-day status view and the Night multiplier disagree at the year boundary)',
    );
    await expect(office.getByText(/spoilage\s*[×x]\s*[\d.]+/i)).toBeVisible();
    await expect(office.getByText(/fresh for 180 days/i)).toBeVisible();
  });

  test('Wet holding, shrink, heating and mycotoxin progress visibly over nights.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: the desk shows current risk flags, not nightly progression; no Night shrink, wet-holding day or mycotoxin line is rendered (results: GB-02 Medium - lots without a recorded temperature are gated at the fixed 25 °C warm-grain assumption)',
    );
    await expect(office.getByText(/Night shrink/i)).toBeVisible();
    await expect(office.getByText(/mycotoxin/i).first()).toBeVisible();
  });

  test("Unsafe bin entry is refused with each gate's status and a fix.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no bin-entry action or per-gate safety checklist (oxygen, crust, harness, standby observer) with fixes is rendered',
    );
    // Engine authority (results stage 2/9): entry is refused unless the O2,
    // crust, harness and standby-observer gates are all satisfied.
    const { sessionId } = await createSession(page.request);
    try {
      const refused = await submitTurn(page.request, sessionId, [
        { name: 'enter_bin', args: { structureId: 'grain_bin_hopper' } },
      ]);
      expect(refused.ok, 'entry without the safety gates is refused').toBe(
        false,
      );
      expect(JSON.stringify(refused)).toMatch(/oxygen|harness|observer/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
    await expect(
      office.getByRole('region', { name: /Bin entry/ }),
    ).toBeVisible();
    await expect(office.getByText(/19\.5%/)).toBeVisible();
  });

  test('A failed structure raises spoilage on its contents.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Condition', { exact: true })).toBeVisible();
    await expect(office.getByText(/Status is read from published flags/)).toBeVisible();
    test.fail(
      true,
      'gap: the status chip can read Failed, but no raised spoilage multiplier is shown on the lots inside a failed structure (results: GB-04 High - the opening hopper bin is not linked to grain_bin/silo, so a failed asset never raises its Night multiplier to 1.25 nor returns STRUCTURE_FAILED on store)',
    );
    await expect(office.getByText(/spoilage step/i)).toBeVisible();
    await expect(office.getByText(/structured? failed/i).first()).toBeVisible();
  });

  test('Storm/flood damage and protection are reachable.', async ({ page }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Storm damage', { exact: true })).toBeVisible();
    await expect(
      office.getByText('Flood protection', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: storm damage and flood exposure are read-outs on the structure detail; no protection action or storm panel is reachable from the card',
    );
    await expect(
      office.getByRole('region', { name: 'Storm and flood protection' }),
    ).toBeVisible();
    await expect(office.getByText(/40%/).first()).toBeVisible();
  });

  test('Repair clears storm damage only at full condition.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Condition', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no repair quote separates condition repair from storm-damage clearing, and no line states when storm damage clears (results stage 7: the engine zeroes storm damage only at condition 100 and scales it otherwise)',
    );
    await expect(
      office.getByText(/storm damage clears only at (full|100%)/i),
    ).toBeVisible();
    await expect(office.getByText(/damage remaining/i).first()).toBeVisible();
  });

  test('Stored grade reaches the sale price.', async ({ page }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no stored lot shows its grade feeding a sale price, and the desk has no sale action (results stage 9: grade aging and the mycotoxin >= 50 sample-grade rule are engine-live at every outlet)',
    );
    await expect(office.getByText(/projected grade/i)).toBeVisible();
    await expect(office.getByText(/sample grade/i).first()).toBeVisible();
  });

  test('The AI cockpit can replay a storage year and show losses.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a storage year or of its losses',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw bin or lot id appears; destinations are picked by name with free bushels, moisture and prep state.', async ({
    page,
  }) => {
    await startFarm(page);
    await storage(page);
    test.fail(
      true,
      'gap: structure rows print raw bin ids in mono, and there is no destination picker offering free bushels, moisture and prep state as a choice',
    );
    await noEngineIds(page);
  });

  test('Bushels are bounded by free capacity and the shortfall is shown, not silently trimmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText(/free$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: free capacity is displayed, but there is no bushels input to bound and no shortfall message when a load exceeds it (results stage 5: store_grain refuses UNSAFE_STORAGE with the shortfall and leaves state unchanged)',
    );
    await expect(office.getByText(/shortfall/i)).toBeVisible();
  });

  test('Every safety gate is a named red/green line with its fix, and entry stays refused until all pass.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no safety gate list exists, so no gate is named red or green with a fix and entry is never attempted',
    );
    await expect(office.getByText(/refused until all pass/i)).toBeVisible();
    await expect(
      office.getByRole('checkbox', { name: /harness|observer|oxygen/i }).first(),
    ).toBeVisible();
  });

  test('The fill and draw dialogs end in a receipt with bushels before/after, shrink and grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: there are no fill or draw dialogs, so no receipt with bushels before/after, shrink and grade exists',
    );
    await expect(
      office.getByRole('region', { name: /Fill receipt|Draw receipt/ }),
    ).toBeVisible();
  });

  test('A test asserts a wet lot into a dry bin raises the mixing warning before the load moves.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no wet-lot-into-dry-bin scenario can be set up - there is no fill dialog and no mixing warning to raise (results stage 3: binMixingSpoilageShare is consumed by the Night shrink)',
    );
    await expect(office.getByText(/mixing raises spoilage/i)).toBeVisible();
  });
});
