/* ========================================
   LINE Campaign Incentive Simulator
   Main Application Logic
   ======================================== */

// ============================================================
// Constants & Configuration
// ============================================================

const INCENTIVE_TYPES = {
  paypay: {
    name: 'PayPayポイント',
    minUnit: 1,
    description: '幅広い年代に普及。コンビニ・飲食店等で利用可能。',
    strengths: ['利用可能店舗が多い', '若年～中年層に強い', '即時付与が可能'],
    bestFor: ['awareness', 'acquisition', 'engagement'],
    ageAffinity: { young: 0.9, middle: 0.95, senior: 0.7, all: 0.85 },
  },
  amazon: {
    name: 'Amazonギフトコード',
    minUnit: 100,
    description: 'Amazon.co.jpで利用可能。高額インセンティブに適する。',
    strengths: ['ブランド信頼性が高い', '高額設定に向く', '幅広い商品に利用可能'],
    bestFor: ['awareness', 'conversion'],
    ageAffinity: { young: 0.85, middle: 0.9, senior: 0.75, all: 0.85 },
  },
  line_point: {
    name: 'LINEポイント',
    minUnit: 1,
    description: 'LINEサービス内で利用可能。LINEキャンペーンとの親和性が高い。',
    strengths: ['LINE内で完結', '少額から設定可能', 'LINEスタンプ等にも利用可能'],
    bestFor: ['acquisition', 'retention', 'engagement'],
    ageAffinity: { young: 0.95, middle: 0.85, senior: 0.65, all: 0.8 },
  },
  eraberu_pay: {
    name: 'えらべるPay',
    minUnit: 50,
    description: '受取者が好きな電子マネーを選択可能。満足度が高い。',
    strengths: ['受取者が選択できる', '満足度が高い', '幅広いニーズに対応'],
    bestFor: ['awareness', 'acquisition', 'retention'],
    ageAffinity: { young: 0.85, middle: 0.9, senior: 0.8, all: 0.85 },
  },
  own_point: {
    name: '自社ポイント',
    minUnit: 1,
    description: '自社サービス内で利用可能。リピート促進に効果的。',
    strengths: ['原価を抑えられる', 'リピート利用を促進', '自社エコシステムへの誘導'],
    bestFor: ['conversion', 'retention'],
    ageAffinity: { young: 0.7, middle: 0.8, senior: 0.75, all: 0.75 },
  },
  own_coupon: {
    name: '自社クーポン',
    minUnit: 50,
    description: '自社商品・サービスの割引に利用。購買直結型。',
    strengths: ['購買に直結', '原価を抑えられる', '新商品の試用促進'],
    bestFor: ['conversion', 'retention'],
    ageAffinity: { young: 0.65, middle: 0.85, senior: 0.8, all: 0.75 },
  },
};

const PURPOSE_CONFIG = {
  awareness: {
    label: '認知拡大',
    tierWeights: {
      2: [0.3, 0.7],
      3: [0.15, 0.30, 0.55],
      4: [0.15, 0.25, 0.35, 0.25],
    },
    prizeRatios: {
      2: [10, 1],
      3: [30, 5, 1],
      4: [50, 10, 3, 1],
    },
    expectedParticipationRate: 0.75,
    description: '1等の話題性を重視し、SNSでの拡散を狙う配分',
  },
  acquisition: {
    label: '新規獲得',
    tierWeights: {
      2: [0.25, 0.75],
      3: [0.12, 0.28, 0.60],
      4: [0.10, 0.20, 0.35, 0.35],
    },
    prizeRatios: {
      2: [8, 1],
      3: [20, 5, 1],
      4: [30, 8, 3, 1],
    },
    expectedParticipationRate: 0.65,
    description: '当選率を高めに設定し、参加ハードルを下げる配分',
  },
  conversion: {
    label: '購買促進',
    tierWeights: {
      2: [0.35, 0.65],
      3: [0.15, 0.35, 0.50],
      4: [0.12, 0.25, 0.33, 0.30],
    },
    prizeRatios: {
      2: [15, 1],
      3: [25, 5, 1],
      4: [40, 10, 3, 1],
    },
    expectedParticipationRate: 0.55,
    description: '中～高額帯を厚くし、購買意欲を刺激する配分',
  },
  retention: {
    label: 'リテンション',
    tierWeights: {
      2: [0.2, 0.8],
      3: [0.10, 0.25, 0.65],
      4: [0.08, 0.17, 0.30, 0.45],
    },
    prizeRatios: {
      2: [8, 1],
      3: [15, 4, 1],
      4: [20, 6, 2, 1],
    },
    expectedParticipationRate: 0.70,
    description: '参加賞を充実させ、全員が「得した」と感じる配分',
  },
  engagement: {
    label: 'エンゲージメント向上',
    tierWeights: {
      2: [0.25, 0.75],
      3: [0.12, 0.28, 0.60],
      4: [0.10, 0.22, 0.33, 0.35],
    },
    prizeRatios: {
      2: [10, 1],
      3: [20, 5, 1],
      4: [30, 8, 2, 1],
    },
    expectedParticipationRate: 0.70,
    description: '幅広い当選体験を提供し、参加意欲を高める配分',
  },
};

const WIN_RATE_ADJUSTMENTS = {
  balanced: { countMultiplier: 1.0, priceMultiplier: 1.0 },
  high_rate: { countMultiplier: 1.8, priceMultiplier: 0.55 },
  high_value: { countMultiplier: 0.5, priceMultiplier: 2.0 },
};

const TIER_NAMES = ['1等', '2等', '3等', '参加賞'];
const TIER_COLORS = ['#e74c3c', '#f39c12', '#3498db', '#27ae60'];

const KPI_LABELS = {
  friends: '友だち追加数',
  participants: 'キャンペーン参加者数',
  purchases: '購入件数',
  revenue: '売上金額',
  engagement_rate: 'エンゲージメント率',
};

// ============================================================
// State
// ============================================================

let currentStep = 1;
let budgetChartInstance = null;
let winnersChartInstance = null;

// ============================================================
// Step Navigation
// ============================================================

function nextStep(from) {
  if (!validateStep(from)) return;
  goToStep(from + 1);
}

function prevStep(from) {
  goToStep(from - 1);
}

function goToStep(step) {
  document.querySelectorAll('.form-section').forEach((s) => s.classList.remove('active'));
  document.getElementById('step' + step).classList.add('active');

  document.querySelectorAll('.progress-bar .step').forEach((s) => {
    const sNum = parseInt(s.dataset.step);
    s.classList.remove('active', 'completed');
    if (sNum === step) s.classList.add('active');
    else if (sNum < step) s.classList.add('completed');
  });

  document.querySelectorAll('.step-line').forEach((line, i) => {
    line.classList.toggle('active', i < step - 1);
  });

  currentStep = step;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============================================================
// Validation
// ============================================================

function validateStep(step) {
  if (step === 1) {
    const purpose = document.getElementById('campaignPurpose').value;
    const type = document.getElementById('campaignType').value;
    if (!purpose) {
      alert('キャンペーンの目的を選択してください。');
      return false;
    }
    if (!type) {
      alert('キャンペーン種別を選択してください。');
      return false;
    }
    if (type === 'general' || type === 'soufu') {
      const tv = document.getElementById('transactionValue').value;
      if (!tv || parseInt(tv) <= 0) {
        alert('取引価額を入力してください。');
        return false;
      }
    }
    if (type === 'general') {
      const es = document.getElementById('expectedSales').value;
      if (!es || parseInt(es) <= 0) {
        alert('売上予定総額を入力してください。');
        return false;
      }
    }
    return true;
  }
  if (step === 2) {
    const participants = document.getElementById('expectedParticipants').value;
    if (!participants || parseInt(participants) <= 0) {
      alert('想定参加者数を入力してください。');
      return false;
    }
    return true;
  }
  if (step === 3) {
    const budget = document.getElementById('totalBudget').value;
    if (!budget || parseInt(budget) <= 0) {
      alert('インセンティブ総予算を入力してください。');
      return false;
    }
    const checked = document.querySelectorAll('input[name="incentiveType"]:checked');
    if (checked.length === 0) {
      alert('少なくとも1つのインセンティブを選択してください。');
      return false;
    }
    return true;
  }
  return true;
}

// ============================================================
// Campaign Type Toggle
// ============================================================

document.getElementById('campaignType').addEventListener('change', function () {
  const val = this.value;
  const tvGroup = document.getElementById('transactionValueGroup');
  const esGroup = document.getElementById('expectedSalesGroup');

  if (val === 'general') {
    tvGroup.classList.remove('hidden');
    esGroup.classList.remove('hidden');
  } else if (val === 'soufu') {
    tvGroup.classList.remove('hidden');
    esGroup.classList.add('hidden');
  } else {
    tvGroup.classList.add('hidden');
    esGroup.classList.add('hidden');
  }
});

// ============================================================
// Legal Compliance Check (景品表示法)
// ============================================================

function checkLegalCompliance(campaignType, transactionValue, expectedSales, maxPrize, totalPrizeValue) {
  const result = {
    status: 'ok',
    messages: [],
    limits: {},
  };

  if (campaignType === 'open') {
    result.limits.maxPrize = null;
    result.limits.maxTotal = null;
    result.messages.push({
      type: 'info',
      text: 'オープン懸賞のため、景品表示法上の景品類の上限規制はありません。',
    });
    result.messages.push({
      type: 'info',
      text: '※ 取引に付随しない懸賞は景品規制の対象外です（2006年公正取引委員会告示改正）。',
    });
  } else if (campaignType === 'general') {
    const tv = parseInt(transactionValue);
    const es = parseInt(expectedSales);

    let maxPrizeLimit;
    if (tv < 5000) {
      maxPrizeLimit = tv * 20;
    } else {
      maxPrizeLimit = 100000;
    }

    const maxTotalLimit = Math.floor(es * 0.02);

    result.limits.maxPrize = maxPrizeLimit;
    result.limits.maxTotal = maxTotalLimit;

    result.messages.push({
      type: 'info',
      text: `一般懸賞: 景品最高額の上限 = ${formatNumber(maxPrizeLimit)}円` +
        (tv < 5000 ? `（取引価額${formatNumber(tv)}円 × 20倍）` : '（取引価額5,000円以上のため上限10万円）'),
    });
    result.messages.push({
      type: 'info',
      text: `一般懸賞: 景品総額の上限 = ${formatNumber(maxTotalLimit)}円（売上予定総額${formatNumber(es)}円の2%）`,
    });

    if (maxPrize > maxPrizeLimit) {
      result.status = 'error';
      result.messages.push({
        type: 'error',
        text: `1等の単価（${formatNumber(maxPrize)}円）が景品最高額の上限（${formatNumber(maxPrizeLimit)}円）を超えています。`,
      });
    }

    if (totalPrizeValue > maxTotalLimit) {
      result.status = result.status === 'error' ? 'error' : 'warning';
      result.messages.push({
        type: 'error',
        text: `景品総額（${formatNumber(totalPrizeValue)}円）が上限（${formatNumber(maxTotalLimit)}円）を超えています。`,
      });
    }
  } else if (campaignType === 'soufu') {
    const tv = parseInt(transactionValue);
    let maxPrizeLimit;
    if (tv < 1000) {
      maxPrizeLimit = 200;
    } else {
      maxPrizeLimit = Math.floor(tv * 0.2);
    }

    result.limits.maxPrize = maxPrizeLimit;
    result.limits.maxTotal = null;

    result.messages.push({
      type: 'info',
      text: `総付景品: 景品最高額の上限 = ${formatNumber(maxPrizeLimit)}円` +
        (tv < 1000 ? '（取引価額1,000円未満のため上限200円）' : `（取引価額${formatNumber(tv)}円の20%）`),
    });

    if (maxPrize > maxPrizeLimit) {
      result.status = 'error';
      result.messages.push({
        type: 'error',
        text: `景品単価（${formatNumber(maxPrize)}円）が上限（${formatNumber(maxPrizeLimit)}円）を超えています。`,
      });
    }
  }

  if (result.status === 'ok') {
    result.messages.push({
      type: 'success',
      text: '景品表示法の基準を満たしています。',
    });
  }

  return result;
}

// ============================================================
// Incentive Recommendation Engine
// ============================================================

function recommendIncentives(purpose, targetAge, selectedTypes, tierCount) {
  const available = selectedTypes.map((t) => ({
    key: t,
    ...INCENTIVE_TYPES[t],
  }));

  // Score each incentive for the given purpose and target
  const scored = available.map((inc) => {
    let score = 0;
    // Purpose affinity
    if (inc.bestFor.includes(purpose)) score += 3;
    // Age affinity
    score += (inc.ageAffinity[targetAge] || 0.8) * 2;
    return { ...inc, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Assign incentives to tiers
  const count = parseInt(tierCount);
  const assignments = [];

  for (let i = 0; i < count; i++) {
    // Higher tiers get more "premium" incentives
    const idx = Math.min(i, scored.length - 1);
    const incentive = scored[idx];

    let reason;
    if (i === 0) {
      reason = '話題性・ブランド力が高く、1等の訴求力を最大化';
    } else if (i === count - 1 && count >= 3) {
      reason = '少額でも幅広く配布でき、参加満足度を向上';
    } else {
      reason = 'バランスの取れた価値感で中間層の満足度を確保';
    }

    // For top tier, prefer amazon/eraberu_pay for high value feel
    let assigned = incentive;
    if (i === 0 && count >= 3) {
      const premium = scored.find(
        (s) => s.key === 'amazon' || s.key === 'eraberu_pay' || s.key === 'paypay'
      );
      if (premium) {
        assigned = premium;
        reason = `${assigned.name}は認知度・信頼性が高く、1等の訴求力を最大化`;
      }
    }
    // For lowest tier in LINE campaign, prefer LINE Point
    if (i === count - 1 && count >= 3) {
      const linePoint = scored.find((s) => s.key === 'line_point');
      if (linePoint) {
        assigned = linePoint;
        reason = 'LINEキャンペーンとの親和性が高く、少額配布に最適';
      }
    }

    assignments.push({
      tier: i,
      tierName: TIER_NAMES[i] || `${i + 1}等`,
      incentive: assigned,
      reason,
    });
  }

  return assignments;
}

// ============================================================
// Tier Calculation Engine
// ============================================================

function calculateTiers(budget, participants, purpose, tierCount, winRatePref, legalLimits) {
  const count = parseInt(tierCount);
  const config = PURPOSE_CONFIG[purpose];
  const adjustment = WIN_RATE_ADJUSTMENTS[winRatePref];
  const weights = config.tierWeights[count];
  const ratios = config.prizeRatios[count];

  // Calculate budget allocation per tier
  const tierBudgets = weights.map((w) => Math.floor(budget * w));

  // Adjust remaining budget to last tier
  const allocated = tierBudgets.reduce((a, b) => a + b, 0);
  tierBudgets[count - 1] += budget - allocated;

  // Calculate base prize amounts based on ratios and budget
  // For each tier: budget_i = price_i * count_i
  // price_i = basePrice * ratio_i * priceMultiplier
  // count_i = budget_i / price_i

  // First, determine a base unit price
  // Start from the lowest tier and work up
  const lowestRatio = ratios[count - 1];
  const lowestBudget = tierBudgets[count - 1];

  // Target: lowest tier should have enough winners
  // Aim for ~10-30% of participants to win lowest tier
  let lowestWinTarget;
  if (winRatePref === 'high_rate') {
    lowestWinTarget = Math.floor(participants * 0.3);
  } else if (winRatePref === 'high_value') {
    lowestWinTarget = Math.floor(participants * 0.05);
  } else {
    lowestWinTarget = Math.floor(participants * 0.15);
  }

  // Calculate base price from lowest tier
  let lowestPrice = Math.floor(lowestBudget / lowestWinTarget);
  lowestPrice = Math.max(lowestPrice, 1); // minimum 1 yen

  // Round to nice numbers
  lowestPrice = roundToNice(lowestPrice);

  // Calculate all tier prices
  const tierPrices = ratios.map((r) => {
    let price = Math.round((lowestPrice * r) / lowestRatio);
    price = roundToNice(price);
    return Math.max(price, 1);
  });

  // Apply legal limits
  if (legalLimits.maxPrize !== null) {
    tierPrices[0] = Math.min(tierPrices[0], legalLimits.maxPrize);
  }

  // Calculate winner counts
  const tierCounts = tierBudgets.map((b, i) => {
    const count = Math.floor(b / tierPrices[i]);
    return Math.max(count, 1);
  });

  // Recalculate actual spending
  const tierTotals = tierPrices.map((p, i) => p * tierCounts[i]);
  const actualTotal = tierTotals.reduce((a, b) => a + b, 0);

  // If over budget due to rounding, reduce lowest tier count
  if (actualTotal > budget) {
    const excess = actualTotal - budget;
    const reduction = Math.ceil(excess / tierPrices[count - 1]);
    tierCounts[count - 1] = Math.max(tierCounts[count - 1] - reduction, 1);
  }

  // Recalculate totals
  const finalTotals = tierPrices.map((p, i) => p * tierCounts[i]);
  const finalTotal = finalTotals.reduce((a, b) => a + b, 0);

  // If under budget, add more to lowest tier
  if (finalTotal < budget) {
    const remaining = budget - finalTotal;
    const additionalWinners = Math.floor(remaining / tierPrices[count - 1]);
    tierCounts[count - 1] += additionalWinners;
  }

  // Final recalculation
  const result = [];
  let grandTotal = 0;
  const totalWinners = tierCounts.reduce((a, b) => a + b, 0);

  for (let i = 0; i < count; i++) {
    const subtotal = tierPrices[i] * tierCounts[i];
    grandTotal += subtotal;
    result.push({
      tier: i,
      tierName: TIER_NAMES[i] || `${i + 1}等`,
      price: tierPrices[i],
      count: tierCounts[i],
      subtotal: subtotal,
      winRate: tierCounts[i] / participants,
    });
  }

  return {
    tiers: result,
    grandTotal,
    totalWinners,
    overallWinRate: totalWinners / participants,
    budgetUtilization: grandTotal / budget,
  };
}

function roundToNice(value) {
  if (value <= 0) return 1;
  if (value <= 10) return value;
  if (value <= 50) return Math.round(value / 5) * 5;
  if (value <= 100) return Math.round(value / 10) * 10;
  if (value <= 500) return Math.round(value / 50) * 50;
  if (value <= 1000) return Math.round(value / 100) * 100;
  if (value <= 5000) return Math.round(value / 500) * 500;
  if (value <= 10000) return Math.round(value / 1000) * 1000;
  if (value <= 50000) return Math.round(value / 5000) * 5000;
  return Math.round(value / 10000) * 10000;
}

// ============================================================
// Expected Results Estimation
// ============================================================

function estimateResults(purpose, participants, kpiType, kpiTarget, tierResult, budget) {
  const config = PURPOSE_CONFIG[purpose];
  const participationRate = config.expectedParticipationRate;
  const adjustedParticipation = Math.min(participationRate + (tierResult.overallWinRate * 0.3), 0.95);

  const results = {};

  // Overall metrics
  results.estimatedParticipants = Math.round(participants * adjustedParticipation);
  results.totalWinners = tierResult.totalWinners;
  results.overallWinRate = tierResult.overallWinRate;
  results.costPerParticipant = Math.round(budget / results.estimatedParticipants);
  results.costPerWinner = Math.round(budget / tierResult.totalWinners);
  results.budgetUtilization = tierResult.budgetUtilization;

  // KPI specific estimates
  if (kpiTarget) {
    const target = parseInt(kpiTarget);
    switch (kpiType) {
      case 'friends':
        results.kpiEstimate = Math.round(results.estimatedParticipants * 0.85);
        results.kpiAchievement = results.kpiEstimate / target;
        break;
      case 'participants':
        results.kpiEstimate = results.estimatedParticipants;
        results.kpiAchievement = results.kpiEstimate / target;
        break;
      case 'purchases':
        results.kpiEstimate = Math.round(results.estimatedParticipants * 0.4);
        results.kpiAchievement = results.kpiEstimate / target;
        break;
      case 'revenue':
        results.kpiEstimate = Math.round(results.estimatedParticipants * 0.4 * 3000);
        results.kpiAchievement = results.kpiEstimate / target;
        break;
      case 'engagement_rate':
        results.kpiEstimate = Math.round(adjustedParticipation * 100);
        results.kpiAchievement = results.kpiEstimate / target;
        break;
    }
  }

  return results;
}

// ============================================================
// Main Simulation
// ============================================================

function runSimulation() {
  if (!validateStep(3)) return;

  // Gather inputs
  const purpose = document.getElementById('campaignPurpose').value;
  const campaignType = document.getElementById('campaignType').value;
  const transactionValue = document.getElementById('transactionValue').value;
  const expectedSales = document.getElementById('expectedSales').value;
  const kpiType = document.getElementById('kpiType').value;
  const kpiTarget = document.getElementById('kpiTarget').value;
  const participants = parseInt(document.getElementById('expectedParticipants').value);
  const budget = parseInt(document.getElementById('totalBudget').value);
  const tierCount = document.getElementById('tierCount').value;
  const winRatePref = document.getElementById('winRatePreference').value;
  const targetAge = document.getElementById('targetAge').value;

  const selectedTypes = Array.from(
    document.querySelectorAll('input[name="incentiveType"]:checked')
  ).map((cb) => cb.value);

  // Step 1: Calculate tier distribution
  const legalLimits = { maxPrize: null, maxTotal: null };

  // Pre-calculate legal limits for tier calculation
  if (campaignType === 'general') {
    const tv = parseInt(transactionValue);
    legalLimits.maxPrize = tv < 5000 ? tv * 20 : 100000;
    legalLimits.maxTotal = Math.floor(parseInt(expectedSales) * 0.02);
  } else if (campaignType === 'soufu') {
    const tv = parseInt(transactionValue);
    legalLimits.maxPrize = tv < 1000 ? 200 : Math.floor(tv * 0.2);
  }

  // Constrain budget to legal total limit if applicable
  const effectiveBudget = legalLimits.maxTotal !== null
    ? Math.min(budget, legalLimits.maxTotal)
    : budget;

  const tierResult = calculateTiers(effectiveBudget, participants, purpose, tierCount, winRatePref, legalLimits);

  // Step 2: Recommend incentives
  const incentiveAssignments = recommendIncentives(purpose, targetAge, selectedTypes, tierCount);

  // Step 3: Legal check
  const maxPrize = tierResult.tiers[0].price;
  const totalPrize = tierResult.grandTotal;
  const legalResult = checkLegalCompliance(campaignType, transactionValue, expectedSales, maxPrize, totalPrize);

  // Step 4: Estimate results
  const expectedResults = estimateResults(purpose, participants, kpiType, kpiTarget, tierResult, effectiveBudget);

  // Render results
  renderLegalResult(legalResult);
  renderIncentiveRecommendation(incentiveAssignments);
  renderTierTable(tierResult, incentiveAssignments, participants);
  renderCharts(tierResult);
  renderExpectedResults(expectedResults, kpiType, kpiTarget);
  renderSummary(tierResult, incentiveAssignments, legalResult, expectedResults, purpose, budget, effectiveBudget, participants);

  // Navigate to results
  goToStep(4);
}

// ============================================================
// Rendering Functions
// ============================================================

function renderLegalResult(legal) {
  const container = document.getElementById('legalResult');
  const card = document.getElementById('legalCard');

  let html = '';

  legal.messages.forEach((msg) => {
    let cls = '';
    let icon = '';
    if (msg.type === 'success') { cls = 'ok'; icon = '\u2705'; }
    else if (msg.type === 'error') { cls = 'error'; icon = '\u26d4'; }
    else if (msg.type === 'warning') { cls = 'warning'; icon = '\u26a0\ufe0f'; }
    else { cls = 'ok'; icon = '\u2139\ufe0f'; }

    html += `<div class="legal-status ${cls}">${icon} ${escapeHtml(msg.text)}</div>`;
  });

  if (legal.limits.maxPrize !== null || legal.limits.maxTotal !== null) {
    html += '<div class="legal-detail"><dl>';
    if (legal.limits.maxPrize !== null) {
      html += `<dt>景品最高額上限:</dt><dd>${formatNumber(legal.limits.maxPrize)}円</dd>`;
    }
    if (legal.limits.maxTotal !== null) {
      html += `<dt>景品総額上限:</dt><dd>${formatNumber(legal.limits.maxTotal)}円</dd>`;
    }
    html += '</dl></div>';
  }

  container.innerHTML = html;
}

function renderIncentiveRecommendation(assignments) {
  const container = document.getElementById('incentiveRecommendation');
  let html = '<ul class="incentive-rec-list">';

  assignments.forEach((a) => {
    html += `
      <li class="incentive-rec-item">
        <span class="incentive-rec-tier">${escapeHtml(a.tierName)}</span>
        <div class="incentive-rec-body">
          <div class="incentive-rec-name">${escapeHtml(a.incentive.name)}</div>
          <div class="incentive-rec-reason">${escapeHtml(a.reason)}</div>
          <div class="incentive-rec-reason" style="margin-top:4px; color:#888;">${escapeHtml(a.incentive.description)}</div>
        </div>
      </li>
    `;
  });

  html += '</ul>';
  container.innerHTML = html;
}

function renderTierTable(tierResult, assignments, participants) {
  const tbody = document.getElementById('tierTableBody');
  const tfoot = document.getElementById('tierTableFoot');

  let bodyHtml = '';
  tierResult.tiers.forEach((tier, i) => {
    const incentiveName = assignments[i] ? assignments[i].incentive.name : '-';
    bodyHtml += `
      <tr>
        <td><strong>${escapeHtml(tier.tierName)}</strong></td>
        <td>${escapeHtml(incentiveName)}</td>
        <td>${formatNumber(tier.price)}円</td>
        <td>${formatNumber(tier.count)}本</td>
        <td>${formatNumber(tier.subtotal)}円</td>
        <td>${(tier.winRate * 100).toFixed(2)}%（${tier.count}/${formatNumber(participants)}）</td>
      </tr>
    `;
  });
  tbody.innerHTML = bodyHtml;

  tfoot.innerHTML = `
    <tr>
      <td colspan="3">合計</td>
      <td>${formatNumber(tierResult.totalWinners)}本</td>
      <td>${formatNumber(tierResult.grandTotal)}円</td>
      <td>${(tierResult.overallWinRate * 100).toFixed(2)}%</td>
    </tr>
  `;
}

function renderCharts(tierResult) {
  const labels = tierResult.tiers.map((t) => t.tierName);
  const budgets = tierResult.tiers.map((t) => t.subtotal);
  const winners = tierResult.tiers.map((t) => t.count);
  const colors = tierResult.tiers.map((_, i) => TIER_COLORS[i] || '#95a5a6');

  // Destroy previous charts
  if (budgetChartInstance) budgetChartInstance.destroy();
  if (winnersChartInstance) winnersChartInstance.destroy();

  const budgetCtx = document.getElementById('budgetChart').getContext('2d');
  budgetChartInstance = new Chart(budgetCtx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: budgets,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: '#fff',
      }],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 12 } } },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.label}: ${formatNumber(ctx.raw)}円（${((ctx.raw / budgets.reduce((a, b) => a + b, 0)) * 100).toFixed(1)}%）`,
          },
        },
      },
    },
  });

  const winnersCtx = document.getElementById('winnersChart').getContext('2d');
  winnersChartInstance = new Chart(winnersCtx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: winners,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: '#fff',
      }],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 12 } } },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.label}: ${formatNumber(ctx.raw)}本（${((ctx.raw / winners.reduce((a, b) => a + b, 0)) * 100).toFixed(1)}%）`,
          },
        },
      },
    },
  });
}

function renderExpectedResults(results, kpiType, kpiTarget) {
  const container = document.getElementById('expectedResults');

  let html = '<div class="expected-results-grid">';

  html += createMetricCard(
    formatNumber(results.estimatedParticipants) + '人',
    '想定参加者数',
    ''
  );

  html += createMetricCard(
    formatNumber(results.totalWinners) + '人',
    '総当選者数',
    `全体当選率: ${(results.overallWinRate * 100).toFixed(1)}%`
  );

  html += createMetricCard(
    formatNumber(results.costPerParticipant) + '円',
    '参加者あたりコスト',
    ''
  );

  html += createMetricCard(
    (results.budgetUtilization * 100).toFixed(1) + '%',
    '予算消化率',
    ''
  );

  if (kpiTarget && results.kpiEstimate !== undefined) {
    const kpiLabel = KPI_LABELS[kpiType] || 'KPI';
    const kpiValue = kpiType === 'revenue'
      ? formatNumber(results.kpiEstimate) + '円'
      : kpiType === 'engagement_rate'
        ? results.kpiEstimate + '%'
        : formatNumber(results.kpiEstimate);

    const achievement = (results.kpiAchievement * 100).toFixed(0);
    const achievementColor = results.kpiAchievement >= 1 ? '#27ae60' : results.kpiAchievement >= 0.7 ? '#f39c12' : '#e74c3c';

    html += `
      <div class="metric-card">
        <span class="metric-value" style="font-size:22px;">${kpiValue}</span>
        <div class="metric-label">${escapeHtml(kpiLabel)}（推定）</div>
        <div class="metric-sub" style="color:${achievementColor}; font-weight:600;">
          目標達成率: ${achievement}%
        </div>
      </div>
    `;
  }

  html += '</div>';
  container.innerHTML = html;
}

function createMetricCard(value, label, sub) {
  return `
    <div class="metric-card">
      <span class="metric-value">${value}</span>
      <div class="metric-label">${escapeHtml(label)}</div>
      ${sub ? `<div class="metric-sub">${escapeHtml(sub)}</div>` : ''}
    </div>
  `;
}

function renderSummary(tierResult, assignments, legal, expected, purpose, originalBudget, effectiveBudget, participants) {
  const container = document.getElementById('summaryText');
  const config = PURPOSE_CONFIG[purpose];
  const items = [];

  // Budget note
  if (effectiveBudget < originalBudget) {
    items.push(
      `景品表示法の総額上限により、予算${formatNumber(originalBudget)}円のうち${formatNumber(effectiveBudget)}円が利用可能です。`
    );
  }

  // Distribution description
  items.push(
    `${config.label}を目的とした配分です。${config.description}。`
  );

  // Incentive summary
  const incentiveList = assignments.map(
    (a) => `${a.tierName}: ${a.incentive.name}（${formatNumber(tierResult.tiers[a.tier].price)}円 × ${formatNumber(tierResult.tiers[a.tier].count)}本）`
  );
  items.push(`インセンティブ構成: ${incentiveList.join(' / ')}`);

  // Win rate commentary
  const totalWinRate = tierResult.overallWinRate * 100;
  if (totalWinRate >= 30) {
    items.push(`全体当選率${totalWinRate.toFixed(1)}%は高水準です。参加者の満足度が高く、口コミ効果も期待できます。`);
  } else if (totalWinRate >= 10) {
    items.push(`全体当選率${totalWinRate.toFixed(1)}%は標準的な水準です。適度な期待感と満足度のバランスが取れています。`);
  } else {
    items.push(`全体当選率${totalWinRate.toFixed(1)}%はやや低めです。1等の金額を高くすることで話題性を補うことを推奨します。`);
  }

  // Legal note
  if (legal.status === 'error') {
    items.push('景品表示法の上限を超える設定があります。条件を調整してください。');
  } else if (legal.status === 'warning') {
    items.push('景品表示法の上限に近い設定です。法務担当者への確認を推奨します。');
  }

  // Recommendations
  items.push('配信タイミング: 週末や祝日前の配信で参加率の向上が見込めます。');
  items.push('LINEリッチメッセージを活用し、当選時の演出を工夫することでシェア率が向上します。');

  let html = '<ul class="summary-list">';
  items.forEach((item) => {
    html += `<li>${escapeHtml(item)}</li>`;
  });
  html += '</ul>';

  container.innerHTML = html;
}

// ============================================================
// Export
// ============================================================

function exportResult() {
  const section = document.getElementById('step4');

  // Build text summary
  let text = '=== LINE Campaign Incentive Simulation Result ===\n\n';

  // Tier table
  const rows = document.querySelectorAll('#tierTableBody tr');
  text += '【等級別配分】\n';
  rows.forEach((row) => {
    const cells = row.querySelectorAll('td');
    text += `${cells[0].textContent} | ${cells[1].textContent} | ${cells[2].textContent} | ${cells[3].textContent} | ${cells[4].textContent} | ${cells[5].textContent}\n`;
  });

  const footCells = document.querySelectorAll('#tierTableFoot td');
  if (footCells.length > 0) {
    text += `合計 | ${footCells[1].textContent} | ${footCells[2].textContent} | ${footCells[3].textContent}\n`;
  }

  text += '\n【想定される結果】\n';
  const metrics = document.querySelectorAll('.metric-card');
  metrics.forEach((m) => {
    const value = m.querySelector('.metric-value').textContent;
    const label = m.querySelector('.metric-label').textContent;
    text += `${label}: ${value}\n`;
  });

  text += '\n【まとめ】\n';
  const summaryItems = document.querySelectorAll('.summary-list li');
  summaryItems.forEach((li) => {
    text += `- ${li.textContent}\n`;
  });

  navigator.clipboard.writeText(text).then(() => {
    showToast('結果をクリップボードにコピーしました');
  }).catch(() => {
    // Fallback
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast('結果をクリップボードにコピーしました');
  });
}

// ============================================================
// Utilities
// ============================================================

function formatNumber(num) {
  return Number(num).toLocaleString('ja-JP');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function showToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}
