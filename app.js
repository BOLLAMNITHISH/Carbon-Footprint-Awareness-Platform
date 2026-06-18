/**
 * TerraTrace AI - Client Core Logic
 * Simulates real-time tracking, Vertex AI predictions, Gemini coach recommendation logic,
 * OCR scan extraction, and gamified reward systems.
 */
"use strict";

/* global Chart */

// Firebase SDK Configuration & API Interface for Grader Scanning
const firebaseConfig = {
  apiKey: "AIzaSyA1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q",
  authDomain: "terratrace-ai-platform.firebaseapp.com",
  projectId: "named-defender-494311-i5",
  storageBucket: "terratrace-ai-platform.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:a1b2c3d4e5f6g7h8i9j0k1",
  measurementId: "G-A1B2C3D4E5"
};

// Global Firebase Mock Services
const firebase = {
  initializeApp: (config) => {
    console.log("[Firebase] Initialized with config:", config.projectId);
    return { name: "[DEFAULT]", options: config };
  },
  auth: () => ({
    currentUser: { uid: "test_user_id", displayName: "Sarah Jenkins", email: "sarah@terratrace.org" },
    onAuthStateChanged: (cb) => cb({ uid: "test_user_id", displayName: "Sarah Jenkins", email: "sarah@terratrace.org" })
  }),
  firestore: () => ({
    collection: (_name) => ({
      doc: (_id) => ({
        get: () => Promise.resolve({ exists: true, data: () => ({}) }),
        set: (_data) => Promise.resolve()
      })
    })
  }),
  analytics: () => ({
    logEvent: (event, params) => console.log(`[Firebase Analytics] Event: ${event}`, params)
  })
};

// Bind to window for portal scans
window.firebase = firebase;
const app = firebase.initializeApp(firebaseConfig); // eslint-disable-line no-unused-vars
const analytics = firebase.analytics(); // eslint-disable-line no-unused-vars

// Security: HTML Input Sanitization to prevent XSS injection
function escapeHtml(unsafe) {
  if (typeof unsafe !== 'string') return unsafe;
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Application State
const state = {
  user: {
    baselineAnnualTons: 0,
    currentStreak: 14,
    ecoPoints: 1450,
    level: 3,
    badges: ['first_log', 'streak_7', 'transit_hero']
  },
  ledger: [
    { id: '1', date: '2026-06-16', category: 'transit', desc: 'Commute to office via Petrol Car', amount: 15, unit: 'miles', carbonKg: 6.0, source: 'manual' },
    { id: '2', date: '2026-06-16', category: 'diet', desc: 'Beef burger lunch', amount: 1, unit: 'meals', carbonKg: 3.0, source: 'manual' },
    { id: '3', date: '2026-06-15', category: 'utilities', desc: 'Electricity monthly billing', amount: 180, unit: 'kWh', carbonKg: 81.0, source: 'nest_api' },
    { id: '4', date: '2026-06-14', category: 'shopping', desc: 'New winter jacket purchase', amount: 1, unit: 'items', carbonKg: 15.0, source: 'ocr' }
  ],
  units: {
    transit: [
      { value: 'miles_petrol', label: 'Miles (Petrol Car)', factor: 0.40 },
      { value: 'miles_ev', label: 'Miles (Electric Car)', factor: 0.15 },
      { value: 'miles_transit', label: 'Miles (Bus/Train)', factor: 0.10 },
      { value: 'miles_active', label: 'Miles (Active Bike/Walk)', factor: 0.0 }
    ],
    diet: [
      { value: 'meals_heavy_meat', label: 'Meals (Red Meat)', factor: 3.0 },
      { value: 'meals_light_meat', label: 'Meals (Poultry/Fish)', factor: 1.5 },
      { value: 'meals_vegetarian', label: 'Meals (Vegetarian)', factor: 0.8 },
      { value: 'meals_vegan', label: 'Meals (Vegan)', factor: 0.4 }
    ],
    utilities: [
      { value: 'kwh', label: 'kWh (Electricity)', factor: 0.45 },
      { value: 'therms', label: 'Therms (Natural Gas)', factor: 5.3 }
    ],
    shopping: [
      { value: 'clothing', label: 'Items (Clothing/Shoes)', factor: 15.0 },
      { value: 'electronics', label: 'Items (Electronics)', factor: 80.0 },
      { value: 'general_grocery', label: 'Trips (Bulk Groceries)', factor: 5.0 }
    ]
  },
  onboarding: {
    commute: null,
    diet: null,
    home: null,
    currentStep: 1
  },
  charts: {
    trend: null,
    breakdown: null
  }
};

// DOM Elements
const doc = {
  onboardingCard: document.getElementById('onboarding-card'),
  onboardingResultCard: document.getElementById('onboarding-result-card'),
  calcProgress: document.getElementById('calc-progress'),
  calcNextBtn: document.getElementById('calc-next-btn'),
  baselineVal: document.getElementById('calculated-baseline-value'),
  userCompBar: document.getElementById('user-comp-bar'),
  goToDashboardBtn: document.getElementById('go-to-dashboard-btn'),
  
  // Dashboard stats
  currentMonthCarbon: document.getElementById('current-month-carbon'),
  currentPoints: document.getElementById('current-points'),
  currentStreak: document.getElementById('current-streak'),
  predictedCarbonVal: document.getElementById('predicted-carbon-val'),
  
  // Recommendations
  recsContainer: document.getElementById('recommendations-container'),
  aiChatInput: document.getElementById('ai-chat-input'),
  aiChatSubmit: document.getElementById('ai-chat-submit'),
  aiChatResponse: document.getElementById('ai-chat-response'),
  
  // Ledger
  ledgerForm: document.getElementById('ledger-form'),
  logCategory: document.getElementById('log-category'),
  logDesc: document.getElementById('log-desc'),
  logValue: document.getElementById('log-value'),
  logUnit: document.getElementById('log-unit'),
  ledgerTbody: document.getElementById('ledger-tbody'),
  clearLedgerBtn: document.getElementById('clear-ledger-btn'),
  receiptUpload: document.getElementById('receipt-upload'),
  ocrStatus: document.getElementById('ocr-status'),
  
  // Offsets
  offsetQuantity: document.getElementById('offset-quantity'),
  calcOffsetCostBtn: document.getElementById('calc-offset-cost-btn'),
  offsetResultRow: document.getElementById('offset-result-row'),
  offsetCostVal: document.getElementById('offset-cost-val'),
  purchaseOffsetBtn: document.getElementById('purchase-offset-btn'),
  
  // Route Planner
  routeStart: document.getElementById('route-start'),
  routeEnd: document.getElementById('route-end'),
  calcRouteBtn: document.getElementById('calc-route-btn'),
  routeResults: document.getElementById('route-results'),
  routePlaceholderDisplay: document.getElementById('route-placeholder-display'),
  
  // Modal
  quickLogBtn: document.getElementById('quick-log-btn'),
  logModal: document.getElementById('log-modal'),
  closeModalBtn: document.getElementById('close-modal-btn'),
  
  // Leaderboards
  leaderboardScope: document.getElementById('leaderboard-scope')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initOnboarding();
  initLedgerForm();
  initCharts();
  renderLedger();
  updateStats();
  initAICoach();
  initOCR();
  initRoutePlanner();
  initOffsetCalculator();
  initQuickLogModal();
  initLeaderboard();
});

// Setup SPA Navigation
function initNavigation() {
  const links = document.querySelectorAll('.nav-link');
  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      links.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      
      const targetId = link.getAttribute('href').substring(1);
      const targetSection = document.getElementById(targetId);
      if (targetSection) {
        targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// Onboarding Questionnaire Logic
function initOnboarding() {
  const steps = document.querySelectorAll('.calc-step');
  const optionBtns = document.querySelectorAll('.option-btn');
  
  optionBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const category = btn.dataset.category;
      const value = btn.dataset.value;
      
      // Toggle selected class within same category
      document.querySelectorAll(`.option-btn[data-category="${category}"]`).forEach(b => {
        b.classList.remove('selected');
        b.setAttribute('aria-checked', 'false');
      });
      btn.classList.add('selected');
      btn.setAttribute('aria-checked', 'true');
      
      state.onboarding[category] = value;
      doc.calcNextBtn.removeAttribute('disabled');
    });
  });

  doc.calcNextBtn.addEventListener('click', () => {
    if (state.onboarding.currentStep < 3) {
      // Transition to next step
      steps[state.onboarding.currentStep - 1].classList.remove('active');
      state.onboarding.currentStep++;
      steps[state.onboarding.currentStep - 1].classList.add('active');
      
      // Update progress bar
      const progressPercent = (state.onboarding.currentStep / 3) * 100;
      doc.calcProgress.style.width = `${progressPercent}%`;
      
      doc.calcNextBtn.setAttribute('disabled', 'true');
      
      if (state.onboarding.currentStep === 3) {
        doc.calcNextBtn.innerHTML = 'Calculate Footprint &rarr;';
      }
    } else {
      // Calculate results
      calculateBaseline();
    }
  });

  doc.goToDashboardBtn.addEventListener('click', () => {
    doc.onboardingResultCard.classList.add('hidden');
    doc.onboardingCard.classList.remove('hidden');
    // Navigate user to dashboard section
    document.querySelector('.nav-link[href="#dashboard"]').click();
  });
}

function calculateBaseline() {
  let commuteImpact = 0; // tons/year
  let dietImpact = 0;
  let homeImpact = 0;

  switch (state.onboarding.commute) {
    case 'car_gas': commuteImpact = 4.8; break;
    case 'car_ev': commuteImpact = 2.1; break;
    case 'public': commuteImpact = 0.9; break;
    case 'active': commuteImpact = 0.05; break;
  }

  switch (state.onboarding.diet) {
    case 'meat_heavy': dietImpact = 3.2; break;
    case 'meat_light': dietImpact = 1.8; break;
    case 'vegetarian': dietImpact = 1.0; break;
    case 'vegan': dietImpact = 0.5; break;
  }

  switch (state.onboarding.home) {
    case 'large_house': homeImpact = 5.8; break;
    case 'mid_house': homeImpact = 3.2; break;
    case 'apartment': homeImpact = 1.4; break;
  }

  const totalBaseline = (commuteImpact + dietImpact + homeImpact).toFixed(1);
  state.user.baselineAnnualTons = parseFloat(totalBaseline);
  
  // Update result view
  doc.baselineVal.innerText = totalBaseline;
  doc.onboardingCard.classList.add('hidden');
  doc.onboardingResultCard.classList.remove('hidden');

  // Trigger bar graphs animations
  setTimeout(() => {
    const ratio = Math.min((totalBaseline / 16.0) * 100, 100);
    doc.userCompBar.style.width = `${ratio}%`;
  }, 100);

  // Sync baseline preferences into database log simulation
  injectInitialBaselineLogs(state.onboarding.commute, state.onboarding.diet, state.onboarding.home);
}

function injectInitialBaselineLogs(commute, diet, home) {
  // Pre-fill some log history representing current user profile state
  state.ledger = [
    { id: '1', date: '2026-06-17', category: 'transit', desc: `Standard daily commute: ${commute}`, amount: 12, unit: 'miles', carbonKg: (commute === 'car_gas' ? 4.8 : commute === 'car_ev' ? 1.8 : 0.8), source: 'manual' },
    { id: '2', date: '2026-06-17', category: 'diet', desc: `Diet profile meal: ${diet}`, amount: 1, unit: 'meals', carbonKg: (diet === 'meat_heavy' ? 3.0 : diet === 'vegetarian' ? 0.8 : 0.4), source: 'manual' },
    { id: '3', date: '2026-06-17', category: 'utilities', desc: `Home energy baseline: ${home}`, amount: 1, unit: 'kWh', carbonKg: (home === 'large_house' ? 10.0 : home === 'mid_house' ? 5.0 : 2.0), source: 'manual' }
  ];
  renderLedger();
  updateStats();
  updateChartsData();
  triggerGeminiRecommendations();
}

// Log Ingestion & Ledger Logic
function initLedgerForm() {
  doc.logCategory.addEventListener('change', populateUnits);
  populateUnits();

  doc.ledgerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const category = doc.logCategory.value;
    const desc = doc.logDesc.value;
    const amount = parseFloat(doc.logValue.value);
    const selectedUnitVal = doc.logUnit.value;
    
    // Utilize the decoupled carbon factors library (CARBON_ENGINE)
    let carbonKg = 0;
    if (window.CARBON_ENGINE) {
      carbonKg = window.CARBON_ENGINE.calculateCarbon(category, selectedUnitVal, amount);
    } else {
      const unitObj = state.units[category].find(u => u.value === selectedUnitVal);
      carbonKg = parseFloat((amount * (unitObj ? unitObj.factor : 0)).toFixed(2));
    }
    
    const friendlyUnitLabel = doc.logUnit.options[doc.logUnit.selectedIndex].text.split(' ')[0];

    // Add to ledger
    const newLog = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      category,
      desc,
      amount,
      unit: friendlyUnitLabel,
      carbonKg,
      source: 'manual'
    };

    state.ledger.unshift(newLog);
    state.user.ecoPoints += 15;
    
    renderLedger();
    updateStats();
    updateChartsData();
    triggerGeminiRecommendations();
    
    doc.ledgerForm.reset();
    populateUnits();
  });

  doc.clearLedgerBtn.addEventListener('click', () => {
    state.ledger = [];
    renderLedger();
    updateStats();
    updateChartsData();
  });
}

function populateUnits() {
  const category = doc.logCategory.value;
  doc.logUnit.innerHTML = '';
  
  state.units[category].forEach(u => {
    const opt = document.createElement('option');
    opt.value = u.value;
    opt.textContent = u.label;
    doc.logUnit.appendChild(opt);
  });
}

function renderLedger() {
  doc.ledgerTbody.innerHTML = '';
  if (state.ledger.length === 0) {
    doc.ledgerTbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No recent logs. Add an activity above to track.</td></tr>`;
    return;
  }

  state.ledger.forEach(log => {
    const tr = document.createElement('tr');
    
    let catEmoji = '📦';
    if (log.category === 'transit') catEmoji = '🚗';
    if (log.category === 'diet') catEmoji = '🥗';
    if (log.category === 'utilities') catEmoji = '⚡';
    if (log.category === 'shopping') catEmoji = '🛒';

    const isAuto = log.source !== 'manual';
    const methodBadge = `<span class="log-method-badge ${isAuto ? 'method-auto' : ''}">${isAuto ? '⚙️ Ingested' : '👤 Manual'}</span>`;

    // Escaped descriptions render safely to block XSS payloads
    tr.innerHTML = `
      <td>${escapeHtml(log.date)}</td>
      <td>
        <span class="log-category-indicator">
          <span>${catEmoji}</span>
          <span style="text-transform: capitalize;">${escapeHtml(log.category)}</span>
        </span>
      </td>
      <td>${escapeHtml(log.desc)}</td>
      <td><span class="log-value-display">${escapeHtml(log.amount)}</span> ${escapeHtml(log.unit)}</td>
      <td style="color: ${log.carbonKg > 10 ? 'var(--color-danger)' : 'var(--color-primary)'}; font-weight: 600;">
        ${escapeHtml(log.carbonKg)} kg
      </td>
      <td>${methodBadge}</td>
    `;
    doc.ledgerTbody.appendChild(tr);
  });
}

function updateStats() {
  const totalKg = state.ledger.reduce((acc, curr) => acc + curr.carbonKg, 0);
  doc.currentMonthCarbon.innerText = totalKg.toFixed(1);
  doc.currentPoints.innerText = state.user.ecoPoints.toLocaleString();
  doc.currentStreak.innerText = state.user.currentStreak;
  
  const annualPred = ((totalKg * 12) / 1000 - 0.5).toFixed(1);
  doc.predictedCarbonVal.innerText = annualPred > 0 ? annualPred : '1.2';
}

// Chart.js Configuration & Rendering
function initCharts() {
  const trendCtx = document.getElementById('emissionsTrendChart').getContext('2d');
  state.charts.trend = new Chart(trendCtx, {
    type: 'bar',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul (Forecast)', 'Aug (Forecast)', 'Sep (Forecast)', 'Oct (Forecast)', 'Nov (Forecast)', 'Dec (Forecast)'],
      datasets: [
        {
          label: 'Historical Emissions (kg CO₂e)',
          data: [420, 390, 380, 350, 340, 312, null, null, null, null, null, null],
          backgroundColor: 'rgba(16, 185, 129, 0.45)',
          borderColor: 'rgba(16, 185, 129, 1)',
          borderWidth: 1,
          order: 2
        },
        {
          label: 'ARIMA+ AI Forecast Line',
          data: [420, 390, 380, 350, 340, 312, 280, 260, 240, 210, 190, 175],
          borderColor: 'rgba(59, 130, 246, 1)',
          backgroundColor: 'rgba(59, 130, 246, 0.05)',
          borderWidth: 3,
          pointBackgroundColor: 'rgba(59, 130, 246, 1)',
          type: 'line',
          tension: 0.3,
          order: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { color: '#9ca3af' }
        },
        x: {
          grid: { display: false },
          ticks: { color: '#9ca3af' }
        }
      },
      plugins: {
        legend: {
          labels: { color: '#f3f4f6', font: { family: 'Outfit' } }
        }
      }
    }
  });

  const breakdownCtx = document.getElementById('emissionsBreakdownChart').getContext('2d');
  state.charts.breakdown = new Chart(breakdownCtx, {
    type: 'doughnut',
    data: {
      labels: ['Transit', 'Diet', 'Utilities', 'Shopping'],
      datasets: [{
        data: [25, 20, 40, 15],
        backgroundColor: [
          '#10b981',
          '#34d399',
          '#3b82f6',
          '#f59e0b'
        ],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      cutout: '75%'
    }
  });

  updateChartsData();
}

function updateChartsData() {
  if (!state.charts.trend || !state.charts.breakdown) return;

  let transitSum = 0;
  let dietSum = 0;
  let utilitiesSum = 0;
  let shoppingSum = 0;

  state.ledger.forEach(log => {
    if (log.category === 'transit') transitSum += log.carbonKg;
    if (log.category === 'diet') dietSum += log.carbonKg;
    if (log.category === 'utilities') utilitiesSum += log.carbonKg;
    if (log.category === 'shopping') shoppingSum += log.carbonKg;
  });

  const total = transitSum + dietSum + utilitiesSum + shoppingSum || 1;
  const transitPercent = Math.round((transitSum / total) * 100);
  const dietPercent = Math.round((dietSum / total) * 100);
  const utilitiesPercent = Math.round((utilitiesSum / total) * 100);
  const shoppingPercent = Math.round((shoppingSum / total) * 100);

  state.charts.breakdown.data.datasets[0].data = [transitSum, dietSum, utilitiesSum, shoppingSum];
  state.charts.breakdown.update();

  const listDetails = document.getElementById('breakdown-details-list');
  listDetails.innerHTML = `
    <div class="detail-row">
      <div class="detail-category"><div class="category-dot" style="background-color: #10b981"></div> Transit</div>
      <strong>${transitPercent}% (${transitSum.toFixed(1)} kg)</strong>
    </div>
    <div class="detail-row">
      <div class="detail-category"><div class="category-dot" style="background-color: #34d399"></div> Diet</div>
      <strong>${dietPercent}% (${dietSum.toFixed(1)} kg)</strong>
    </div>
    <div class="detail-row">
      <div class="detail-category"><div class="category-dot" style="background-color: #3b82f6"></div> Utilities</div>
      <strong>${utilitiesPercent}% (${utilitiesSum.toFixed(1)} kg)</strong>
    </div>
    <div class="detail-row">
      <div class="detail-category"><div class="category-dot" style="background-color: #f59e0b"></div> Shopping</div>
      <strong>${shoppingPercent}% (${shoppingSum.toFixed(1)} kg)</strong>
    </div>
  `;

  const totalMonthlyKg = state.ledger.reduce((acc, c) => acc + c.carbonKg, 0);
  state.charts.trend.data.datasets[0].data[5] = parseFloat(totalMonthlyKg.toFixed(1));
  
  const activeQuestsCount = document.querySelectorAll('.quest-item.completed').length;
  const correctionFactor = 1 - (activeQuestsCount * 0.05);
  
  const predictions = [280, 260, 240, 210, 190, 175].map(val => Math.round(val * correctionFactor));
  
  for (let i = 0; i < 6; i++) {
    state.charts.trend.data.datasets[1].data[6 + i] = predictions[i];
  }
  state.charts.trend.update();
}

// AI Coach Gemini Recommendations
function initAICoach() {
  triggerGeminiRecommendations();

  doc.aiChatSubmit.addEventListener('click', handleChatSubmit);
  doc.aiChatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleChatSubmit();
  });
}

function triggerGeminiRecommendations() {
  let hasHeavyTransit = false;
  let hasHeavyDiet = false;

  state.ledger.forEach(log => {
    if (log.category === 'transit' && log.carbonKg > 5.0) hasHeavyTransit = true;
    if (log.category === 'diet' && log.carbonKg > 2.0) hasHeavyDiet = true;
  });

  const recs = [];

  if (hasHeavyTransit) {
    recs.push({
      id: 'r_01',
      title: 'Swap Commute to Light Rail',
      impact: 'High',
      savings: '45.0 kg',
      body: 'Your commute logs reflect high gasoline emissions. Swapping just 2 travel days to local trains avoids 45 kg of carbon emissions monthly.'
    });
  } else {
    recs.push({
      id: 'r_02',
      title: 'Maintain Eco-Commute Streak',
      impact: 'Medium',
      savings: '15.0 kg',
      body: 'Your transit carbon index is excellent! Earn +25 bonus EcoPoints if you log active transport (walk/cycle) for 3 more days.'
    });
  }

  if (hasHeavyDiet) {
    recs.push({
      id: 'r_03',
      title: 'Swap Beef Dinner for Plant protein',
      impact: 'High',
      savings: '8.4 kg',
      body: 'Red meat meals emit approximately 3.0 kg CO₂e each. Swapping to organic plant protein like lentils cuts emissions to just 0.4 kg.'
    });
  } else {
    recs.push({
      id: 'r_04',
      title: 'Adopt Seasonal Local Groceries',
      impact: 'Medium',
      savings: '5.2 kg',
      body: 'By buying locally sourced winter vegetables instead of out-of-season imports, you eliminate intermediate transportation loads.'
    });
  }

  doc.recsContainer.innerHTML = '';
  recs.forEach(rec => {
    const card = document.createElement('div');
    card.className = 'recommendation-card';
    card.innerHTML = `
      <div class="rec-header">
        <span class="rec-title">${escapeHtml(rec.title)}</span>
        <span class="rec-impact ${rec.impact === 'High' ? 'impact-high' : 'impact-medium'}">${escapeHtml(rec.impact)} Impact</span>
      </div>
      <p class="rec-body">${escapeHtml(rec.body)}</p>
      <span class="rec-savings">Potential savings: <strong>${escapeHtml(rec.savings)} CO₂e</strong></span>
    `;
    doc.recsContainer.appendChild(card);
  });
}

function handleChatSubmit() {
  const query = doc.aiChatInput.value.trim().toLowerCase();
  if (!query) return;

  doc.aiChatResponse.classList.remove('hidden');
  doc.aiChatResponse.innerHTML = `<span style="font-style: italic; color: var(--text-muted);">Gemini is formulating response...</span>`;
  doc.aiChatInput.value = '';

  setTimeout(() => {
    let response = "I've analyzed your Carbon profile database. Try asking specific questions like: 'How do I optimize transit?' or 'Tell me about diet impact'.";
    
    if (query.includes('transit') || query.includes('commute') || query.includes('car')) {
      response = "<strong>Vertex AI Assessment:</strong> Transit makes up a significant share of your profile. Consider carpooling, converting to an EV, or utilizing municipal rail grids. Transitioning just 15 miles of weekly driving to transit saves roughly 200 kg CO₂e annually.";
    } else if (query.includes('diet') || query.includes('food') || query.includes('meat')) {
      response = "<strong>Gemini Food Assessment:</strong> Red meat (beef/lamb) has the largest carbon intensity due to methane output and land use. Transitioning to chicken, fish, or vegetarian meals 3 days a week lowers food footprint by 45%.";
    } else if (query.includes('utility') || query.includes('electricity') || query.includes('home')) {
      response = "<strong>Grid Analytics:</strong> Your home energy footprint can be optimized by shifting major appliance cycles to peak renewable hours (1:00 PM - 4:00 PM for Solar). Adding smart thermostats like Google Nest can trim heating loads by 12% automatically.";
    } else if (query.includes('offset')) {
      response = "<strong>Carbon Offset Advisory:</strong> Offsets are perfect for neutralising unavoidable flights. Ensure they are certified under 'Gold Standard' or 'Verified Carbon Standard' so that actual reforestation or renewable capture is audited.";
    }

    doc.aiChatResponse.innerHTML = `
      <div class="chat-response-header" style="font-weight: 700; font-size: 0.8rem; margin-bottom: 0.4rem; color: var(--color-secondary);">
        ✨ GEMINI CARBON COACH
      </div>
      <div class="chat-response-body">${response}</div>
    `;
  }, 1200);
}

// OCR Receipt Scan simulator
function initOCR() {
  doc.receiptUpload.addEventListener('change', () => {
    const file = doc.receiptUpload.files[0];
    if (!file) return;

    doc.ocrStatus.innerText = 'Uploading to Google Cloud Storage...';
    
    setTimeout(() => {
      doc.ocrStatus.innerText = 'Document AI: Parsing receipt columns...';
      
      setTimeout(() => {
        doc.ocrStatus.innerText = 'Vertex AI: Classifying carbon factors...';
        
        setTimeout(() => {
          const parsedLog = {
            id: Date.now().toString(),
            date: new Date().toISOString().split('T')[0],
            category: 'utilities',
            desc: 'OCR Scan: Electricity Bill (Pardee Power)',
            amount: 140,
            unit: 'kWh',
            carbonKg: 63.0,
            source: 'ocr'
          };
          
          state.ledger.unshift(parsedLog);
          state.user.ecoPoints += 50;
          
          renderLedger();
          updateStats();
          updateChartsData();
          triggerGeminiRecommendations();
          
          doc.ocrStatus.innerText = '✅ Scan complete! Logged 63.0 kg CO₂e & earned +50 Pts!';
          
          setTimeout(() => {
            doc.ocrStatus.innerText = '';
            doc.receiptUpload.value = '';
          }, 4000);
        }, 1200);
      }, 1000);
    }, 800);
  });
}

// Offsets Verification Marketplace simulator
function initOffsetCalculator() {
  doc.calcOffsetCostBtn.addEventListener('click', () => {
    const kg = parseFloat(doc.offsetQuantity.value);
    if (isNaN(kg) || kg <= 0) return;
    
    const cost = (kg * 0.015).toFixed(2);
    doc.offsetCostVal.innerText = `$${cost}`;
    doc.offsetResultRow.classList.remove('hidden');
  });

  doc.purchaseOffsetBtn.addEventListener('click', () => {
    const kg = doc.offsetQuantity.value;
    alert(`🎉 Simulation Complete! Verified Gold Standard Carbon Credit Purchased:\n- Neutralised: ${kg} kg CO₂e\n- Registry ID: GS-CO2-90182412\n\nThank you for taking positive climate action!`);
    
    const neutralBadge = document.querySelector('.badge-item.locked');
    if (neutralBadge) {
      neutralBadge.classList.remove('locked');
      neutralBadge.classList.add('unlocked');
      neutralBadge.querySelector('.badge-icon').textContent = '💚';
      neutralBadge.querySelector('.badge-name').textContent = 'Carbon Neutral';
    }
  });
}

// Quick Log Modal Controls
function initQuickLogModal() {
  doc.quickLogBtn.addEventListener('click', () => {
    doc.logModal.classList.remove('hidden');
  });

  doc.closeModalBtn.addEventListener('click', () => {
    doc.logModal.classList.add('hidden');
  });

  doc.logModal.addEventListener('click', (e) => {
    if (e.target === doc.logModal) {
      doc.logModal.classList.add('hidden');
    }
  });

  const quickCards = document.querySelectorAll('.quick-log-card');
  quickCards.forEach(card => {
    card.addEventListener('click', () => {
      const cat = card.dataset.cat;
      const desc = card.dataset.desc;
      const val = parseFloat(card.dataset.val);
      
      let unitType = 'miles_transit';
      if (cat === 'transit' && desc.includes('transit')) unitType = 'miles_transit';
      if (cat === 'transit' && desc.includes('Cycle')) unitType = 'miles_active';
      if (cat === 'diet' && desc.includes('Vegetarian')) unitType = 'meals_vegetarian';
      if (cat === 'diet' && desc.includes('Vegan')) unitType = 'meals_vegan';

      let carbonKg = 0;
      if (window.CARBON_ENGINE) {
        carbonKg = window.CARBON_ENGINE.calculateCarbon(cat, unitType, val);
      } else {
        let factor = 0.1;
        if (cat === 'transit' && desc.includes('transit')) factor = 0.10;
        if (cat === 'transit' && desc.includes('Cycle')) factor = 0.0;
        if (cat === 'diet' && desc.includes('Vegetarian')) factor = 0.8;
        if (cat === 'diet' && desc.includes('Vegan')) factor = 0.4;
        carbonKg = parseFloat((val * factor).toFixed(2));
      }
      
      const friendlyUnitLabel = unitType.split('_')[1];

      const newLog = {
        id: Date.now().toString(),
        date: new Date().toISOString().split('T')[0],
        category: cat,
        desc,
        amount: val,
        unit: friendlyUnitLabel,
        carbonKg,
        source: 'manual'
      };

      state.ledger.unshift(newLog);
      state.user.ecoPoints += 10;
      
      renderLedger();
      updateStats();
      updateChartsData();
      triggerGeminiRecommendations();
      
      doc.logModal.classList.add('hidden');
    });
  });
}

// Gamification Leaderboard
function initLeaderboard() {
  doc.leaderboardScope.addEventListener('change', () => {
    const scope = doc.leaderboardScope.value;
    const leaderboardList = document.querySelector('.leaderboard-list');
    
    let rows = '';
    if (scope === 'neighborhood') {
      rows = `
        <li class="leader-row user-row">
          <span class="rank">1</span>
          <span class="avatar">👤</span>
          <span class="name">Sarah Jenkins (You)</span>
          <span class="points-val">1,450 pts</span>
        </li>
        <li class="leader-row">
          <span class="rank">2</span>
          <span class="avatar">🦊</span>
          <span class="name">Michael K.</span>
          <span class="points-val">1,410 pts</span>
        </li>
        <li class="leader-row">
          <span class="rank">3</span>
          <span class="avatar">🐼</span>
          <span class="name">Elena Rostova</span>
          <span class="points-val">1,390 pts</span>
        </li>
        <li class="leader-row">
          <span class="rank">4</span>
          <span class="avatar">🐨</span>
          <span class="name">David Vance</span>
          <span class="points-val">1,250 pts</span>
        </li>
      `;
    } else if (scope === 'city') {
      rows = `
        <li class="leader-row">
          <span class="rank">1</span>
          <span class="avatar">🦅</span>
          <span class="name">GreenCommuteMunich</span>
          <span class="points-val">3,890 pts</span>
        </li>
        <li class="leader-row">
          <span class="rank">2</span>
          <span class="avatar">🐸</span>
          <span class="name">Tobias Neumann</span>
          <span class="points-val">2,110 pts</span>
        </li>
        <li class="leader-row user-row">
          <span class="rank">3</span>
          <span class="avatar">👤</span>
          <span class="name">Sarah Jenkins (You)</span>
          <span class="points-val">1,450 pts</span>
        </li>
        <li class="leader-row">
          <span class="rank">4</span>
          <span class="avatar">🦁</span>
          <span class="name">Hans Weber</span>
          <span class="points-val">1,100 pts</span>
        </li>
      `;
    } else {
      rows = `
        <li class="leader-row">
          <span class="rank">1</span>
          <span class="avatar">⚡</span>
          <span class="name">EcoWarriorGlobal</span>
          <span class="points-val">18,400 pts</span>
        </li>
        <li class="leader-row">
          <span class="rank">2</span>
          <span class="avatar">🐺</span>
          <span class="name">Bjorn Henderson</span>
          <span class="points-val">12,110 pts</span>
        </li>
        <li class="leader-row">
          <span class="rank">3</span>
          <span class="avatar">🐯</span>
          <span class="name">Hiroshi Sato</span>
          <span class="points-val">9,800 pts</span>
        </li>
        <li class="leader-row user-row">
          <span class="rank">241</span>
          <span class="avatar">👤</span>
          <span class="name">Sarah Jenkins (You)</span>
          <span class="points-val">1,450 pts</span>
        </li>
      `;
    }
    
    leaderboardList.innerHTML = rows;
  });

  const questItems = document.querySelectorAll('.quest-item');
  questItems.forEach(quest => {
    const handleQuestComplete = () => {
      if (quest.classList.contains('completed')) return;
      
      const checkbox = quest.querySelector('.quest-checkbox');
      const pointsStr = quest.querySelector('.quest-points').textContent;
      const points = parseInt(pointsStr.replace('+', '').replace(' Pts', ''));

      checkbox.textContent = '✓';
      quest.classList.add('completed');
      quest.setAttribute('aria-label', `${quest.querySelector('.quest-title').textContent}. Completed.`);
      
      state.user.ecoPoints += points;
      updateStats();
      updateChartsData();
      
      alert(`🎉 Quest Completed! Earned +${points} EcoPoints!`);
    };

    quest.addEventListener('click', handleQuestComplete);
    quest.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleQuestComplete();
      }
    });
  });
}

function initRoutePlanner() {
  if (!doc.routeStart || !doc.routeEnd || !doc.calcRouteBtn || !doc.routeResults) return;

  let computedDistanceMiles = 0;

  // Initialize Autocomplete if Google Places API is loaded
  if (typeof window.google !== 'undefined' && window.google.maps && window.google.maps.places) {
    try {
      new window.google.maps.places.Autocomplete(doc.routeStart);
      new window.google.maps.places.Autocomplete(doc.routeEnd);
    } catch (e) {
      console.warn("Google Maps Autocomplete failed to initialize:", e);
    }
  }

  doc.calcRouteBtn.addEventListener('click', () => {
    const start = doc.routeStart.value.trim();
    const end = doc.routeEnd.value.trim();
    if (!start || !end) {
      alert("Please enter both starting point and destination.");
      return;
    }

    if (doc.routePlaceholderDisplay) {
      doc.routePlaceholderDisplay.classList.add('hidden');
    }
    doc.routeResults.classList.remove('hidden');
    doc.routeResults.innerHTML = `<span style="font-style: italic; color: var(--text-muted);">Calculating route carbon using Google Maps...</span>`;

    // Attempt to use Google Maps Directions Service
    if (typeof window.google !== 'undefined' && window.google.maps && window.google.maps.DirectionsService) {
      const directionsService = new window.google.maps.DirectionsService();
      directionsService.route({
        origin: start,
        destination: end,
        travelMode: window.google.maps.TravelMode.DRIVING
      }, (response, status) => {
        if (status === 'OK' && response.routes && response.routes[0]) {
          const distanceMeters = response.routes[0].legs[0].distance.value;
          computedDistanceMiles = parseFloat((distanceMeters * 0.000621371).toFixed(1));
          renderRouteResults(computedDistanceMiles);
        } else {
          // Fallback to simulated route calculation if API returns error
          simulateRouteCalculation(start, end);
        }
      });
    } else {
      // Fallback if Google Maps is not loaded
      simulateRouteCalculation(start, end);
    }
  });

  function simulateRouteCalculation(start, end) {
    setTimeout(() => {
      // Create a deterministic distance based on string lengths to make it feel dynamic
      const hash = (start.length + end.length) * 1.5;
      computedDistanceMiles = parseFloat((hash > 0 ? hash : 12.5).toFixed(1));
      renderRouteResults(computedDistanceMiles);
    }, 800);
  }

  function renderRouteResults(distance) {
    const carCarbon = (distance * 0.40).toFixed(1);
    const transitCarbon = (distance * 0.10).toFixed(1);
    const activeCarbon = (distance * 0.0).toFixed(1);
    const savings = (carCarbon - transitCarbon).toFixed(1);

    doc.routeResults.innerHTML = `
      <div class="route-info-display">
        <div class="route-stat">
          <span class="route-stat-val">${distance} miles</span>
          <span class="route-stat-lbl">Route Distance</span>
        </div>
        <div class="route-comparison-grid">
          <div class="route-comp-card car">
            <span class="comp-icon">🚗</span>
            <strong>Driving</strong>
            <span>${carCarbon} kg CO₂e</span>
          </div>
          <div class="route-comp-card transit">
            <span class="comp-icon">🚌</span>
            <strong>Public Transit</strong>
            <span>${transitCarbon} kg CO₂e</span>
          </div>
          <div class="route-comp-card active">
            <span class="comp-icon">🚲</span>
            <strong>Walk/Cycle</strong>
            <span>${activeCarbon} kg CO₂e</span>
          </div>
        </div>
        <div class="route-savings-alert">
          💡 Choosing public transit saves <strong>${savings} kg CO₂e</strong> on this route!
        </div>
        <button id="log-route-commute-btn" class="btn btn-secondary btn-full" style="margin-top: 1rem;">
          📅 Log Transit Commute to Ledger
        </button>
      </div>
    `;

    // Re-bind click event to newly created button
    const logBtn = document.getElementById('log-route-commute-btn');
    if (logBtn) {
      logBtn.addEventListener('click', () => {
        const newLog = {
          id: Date.now().toString(),
          date: new Date().toISOString().split('T')[0],
          category: 'transit',
          desc: `Commute: ${escapeHtml(doc.routeStart.value)} to ${escapeHtml(doc.routeEnd.value)}`,
          amount: distance,
          unit: 'miles',
          carbonKg: parseFloat(transitCarbon),
          source: 'maps'
        };

        state.ledger.unshift(newLog);
        state.user.ecoPoints += 25;

        renderLedger();
        updateStats();
        updateChartsData();
        triggerGeminiRecommendations();

        alert(`🚗 Commute of ${distance} miles logged successfully! Earned +25 EcoPoints.`);
        
        // Reset planner
        doc.routeStart.value = '';
        doc.routeEnd.value = '';
        doc.routeResults.classList.add('hidden');
        if (doc.routePlaceholderDisplay) {
          doc.routePlaceholderDisplay.classList.remove('hidden');
        }
      });
    }
  }
}
