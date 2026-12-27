/* ==========================================================================
   EXO-KNN Interactive Client Controller
   ========================================================================== */

const PRESETS = {
  kepler442b: {
    Planet_Radius_Earth: 1.12,
    Planet_Mass_Earth: 1.34,
    Equilibrium_Temp_K: 254.0,
    Insolation_Flux_Earth: 0.89,
    Stellar_Effective_Temp_K: 5120.0,
    Orbital_Period_Days: 112.3,
    Bulk_Density_gcc: 5.26,
    Escape_Velocity_kms: 12.23,
    Earth_Similarity_Index: 0.88
  },
  trappist1e: {
    Planet_Radius_Earth: 0.92,
    Planet_Mass_Earth: 0.692,
    Equilibrium_Temp_K: 251.3,
    Insolation_Flux_Earth: 0.662,
    Stellar_Effective_Temp_K: 2566.0,
    Orbital_Period_Days: 6.1,
    Bulk_Density_gcc: 4.90,
    Escape_Velocity_kms: 9.70,
    Earth_Similarity_Index: 0.85
  },
  proxima_b: {
    Planet_Radius_Earth: 1.30,
    Planet_Mass_Earth: 1.63,
    Equilibrium_Temp_K: 234.0,
    Insolation_Flux_Earth: 0.65,
    Stellar_Effective_Temp_K: 3042.0,
    Orbital_Period_Days: 11.18,
    Bulk_Density_gcc: 4.10,
    Escape_Velocity_kms: 12.50,
    Earth_Similarity_Index: 0.74
  },
  hd189733b: {
    Planet_Radius_Earth: 11.2,
    Planet_Mass_Earth: 240.5,
    Equilibrium_Temp_K: 1180.0,
    Insolation_Flux_Earth: 14.5,
    Stellar_Effective_Temp_K: 5040.0,
    Orbital_Period_Days: 2.22,
    Bulk_Density_gcc: 0.94,
    Escape_Velocity_kms: 51.8,
    Earth_Similarity_Index: 0.21
  }
};

function switchTab(btnElement, targetId) {
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
  btnElement.classList.add('active');

  document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));
  const targetPanel = document.getElementById(targetId);
  if (targetPanel) {
    targetPanel.classList.add('active');
  }
}

function applyPreset(presetKey) {
  const data = PRESETS[presetKey];
  if (!data) return;
  Object.entries(data).forEach(([key, val]) => {
    const input = document.getElementById(key);
    if (input) input.value = val;
  });
  submitPrediction();
}

function renderPredictionResult(res) {
  const hero = document.getElementById('resultHero');
  const labelEl = document.getElementById('resClassLabel');
  const confEl = document.getElementById('resConfidenceText');
  const kBadge = document.getElementById('simKBadge');
  const barsContainer = document.getElementById('probBarsContainer');
  const tbody = document.getElementById('neighborsTableBody');

  hero.classList.remove('non-hab', 'opt-hab');
  if (res.predicted_class === 0) hero.classList.add('non-hab');
  if (res.predicted_class === 1) hero.classList.add('opt-hab');

  labelEl.textContent = res.predicted_label;
  confEl.textContent = `Keyakinan Voting Mayoritas: ${res.confidence}% (dengan K = ${res.k_used} tetangga)`;
  kBadge.textContent = `K = ${res.k_used}`;

  const colorMap = {
    'Non-Habitable': '#f43f5e',
    'Optimistic Habitable': '#38bdf8',
    'Conservative Habitable': '#10b981'
  };

  barsContainer.innerHTML = '';
  Object.entries(res.probabilities).forEach(([clsName, pct]) => {
    const row = document.createElement('div');
    row.className = 'prob-row';
    row.innerHTML = `
      <div class="prob-meta">
        <span>${clsName}</span>
        <span>${pct}%</span>
      </div>
      <div class="prob-track">
        <div class="prob-fill" style="width:${pct}%; background:${colorMap[clsName] || '#38bdf8'};"></div>
      </div>
    `;
    barsContainer.appendChild(row);
  });

  tbody.innerHTML = '';
  res.neighbors.forEach(nb => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>#${nb.rank}</strong></td>
      <td>Train-${nb.train_id}</td>
      <td><code>${nb.distance.toFixed(4)}</code></td>
      <td><span class="class-pill pill-${nb.class_id}">${nb.label}</span></td>
      <td>${nb.temp} K</td>
      <td><strong>${nb.esi}</strong></td>
    `;
    tbody.appendChild(tr);
  });
}

async function submitPrediction(event) {
  if (event) event.preventDefault();
  const artifact = window.INITIAL_ARTIFACT;
  const payload = {
    k: parseInt(document.getElementById('kSlider').value, 10)
  };
  artifact.feature_columns.forEach(col => {
    payload[col] = parseFloat(document.getElementById(col).value);
  });

  try {
    const resp = await fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await resp.json();
    if (json.status === 'success') {
      renderPredictionResult(json.result);
    }
  } catch (err) {
    console.error('Prediction error:', err);
  }
}

function initChartsAndTables() {
  const artifact = window.INITIAL_ARTIFACT;
  if (!artifact) return;

  const kVals = artifact.evaluation.k_values;
  const errRates = artifact.evaluation.error_rates;
  const accRates = artifact.evaluation.accuracies;

  // Populate K-search log table
  const kTbody = document.getElementById('kLogTableBody');
  if (kTbody) {
    kVals.forEach((k, idx) => {
      let status = 'Optimal & Stabil';
      let badgeClass = 'pill-2';
      if (k < 3) { status = 'Sensitif Noise (Low K)'; badgeClass = 'pill-1'; }
      else if (k > 6) { status = 'Mulai Underfitting'; badgeClass = 'pill-0'; }
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>K = ${k}</strong></td>
        <td>${errRates[idx].toFixed(2)}%</td>
        <td>${accRates[idx].toFixed(2)}%</td>
        <td><span class="class-pill ${badgeClass}">${status}</span></td>
      `;
      kTbody.appendChild(tr);
    });
  }

  // Chart 1: Overview Elbow Chart
  const ctx1 = document.getElementById('overviewElbowChart');
  if (ctx1) {
    new Chart(ctx1, {
      type: 'line',
      data: {
        labels: kVals,
        datasets: [{
          label: 'Test Error Rate (%)',
          data: errRates,
          borderColor: '#38bdf8',
          backgroundColor: 'rgba(56, 189, 248, 0.14)',
          pointBackgroundColor: kVals.map(k => k === 3 ? '#10b981' : '#f43f5e'),
          pointRadius: kVals.map(k => k === 3 ? 7 : 3.5),
          borderWidth: 2.2,
          fill: true,
          tension: 0.25
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#cbd5e1' } }
        },
        scales: {
          x: { title: { display: true, text: 'Nilai K (1 - 40)', color: '#94a3b8' }, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.08)' } },
          y: { title: { display: true, text: 'Error Rate (%)', color: '#94a3b8' }, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.08)' } }
        }
      }
    });
  }

  // Chart 2: Class Distribution Doughnut
  const ctx2 = document.getElementById('classDistChart');
  if (ctx2) {
    new Chart(ctx2, {
      type: 'doughnut',
      data: {
        labels: ['Non-Habitable (720)', 'Optimistic Habitable (300)', 'Conservative Habitable (180)'],
        datasets: [{
          data: [720, 300, 180],
          backgroundColor: ['#f43f5e', '#38bdf8', '#10b981'],
          borderColor: '#0f172a',
          borderWidth: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: { position: 'bottom', labels: { color: '#cbd5e1', padding: 14 } }
        }
      }
    });
  }

  // Chart 3: Full Elbow Comparison (Error Rate vs Accuracy)
  const ctx3 = document.getElementById('fullElbowChart');
  if (ctx3) {
    new Chart(ctx3, {
      type: 'line',
      data: {
        labels: kVals.map(k => `K=${k}`),
        datasets: [
          {
            label: 'Error Rate (%)',
            data: errRates,
            borderColor: '#f43f5e',
            backgroundColor: 'rgba(244, 63, 94, 0.12)',
            yAxisID: 'y',
            tension: 0.25,
            borderWidth: 2.3
          },
          {
            label: 'Accuracy (%)',
            data: accRates,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.10)',
            yAxisID: 'y1',
            tension: 0.25,
            borderWidth: 2.3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#f1f5f9' } } },
        scales: {
          x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.08)' } },
          y: { type: 'linear', position: 'left', title: { display: true, text: 'Error Rate (%)', color: '#fda4af' }, ticks: { color: '#fda4af' } },
          y1: { type: 'linear', position: 'right', title: { display: true, text: 'Accuracy (%)', color: '#6ee7b7' }, ticks: { color: '#6ee7b7' }, grid: { drawOnChartArea: false } }
        }
      }
    });
  }
}

function openLightbox(imgSrc, caption) {
  document.getElementById('modalImage').src = imgSrc;
  document.getElementById('modalTitle').textContent = caption;
  document.getElementById('lightboxModal').classList.add('open');
}

function closeLightbox() {
  document.getElementById('lightboxModal').classList.remove('open');
}

document.addEventListener('DOMContentLoaded', () => {
  initChartsAndTables();
  const form = document.getElementById('predictForm');
  if (form) {
    form.addEventListener('submit', submitPrediction);
    submitPrediction();
  }
});
