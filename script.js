let currentYear = 2026;

const MONTH_NAMES = ['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const SUFFIXES = ['_K', '_P', '_R'];

function getBaseName(name) {
  for (const suffix of SUFFIXES) {
    if (name.endsWith(suffix)) {
      return name.slice(0, -suffix.length);
    }
  }
  return name;
}

function getAvailableMonths() {
  const yearData = salesData[currentYear];
  if (!yearData) return [];
  return Object.keys(yearData).map(Number).sort((a, b) => a - b);
}

function getLatestMonth() {
  const months = getAvailableMonths();
  return months.length ? months[months.length - 1] : 1;
}

let currentMonth = getLatestMonth();

function getCurrentData() {
  const yearData = salesData[currentYear];
  const monthData = yearData ? yearData[currentMonth] : null;
  return monthData || { employees: [], storeMetas: {} };
}

function getMeta(employee) {
  if (employee.isManager) return employee.managerMeta || employee.meta || 0;
  return employee.meta || 0;
}

function getRole(employee) {
  if (employee.isManager) return 'Gerente';
  if (employee.isAdm) return 'ADM';
  return 'Vendedor';
}

function getRoleBadgeClass(employee) {
  if (employee.isManager) return 'badge-manager';
  if (employee.isAdm) return 'badge-adm';
  return 'badge-seller';
}

function getPercentage(employee) {
  const meta = getMeta(employee);
  if (!meta) return 0;
  return (employee.sales / meta) * 100;
}

function formatPct(value) {
  return value.toFixed(1);
}

function getBadgeClass(percentage) {
  if (percentage >= 100) return 'high';
  if (percentage >= 50) return 'medium';
  return 'low';
}

function getConsolidatedEmployees(employees) {
  const map = {};

  employees.forEach(emp => {
    const baseName = getBaseName(emp.name);
    const meta = getMeta(emp);

    if (!map[baseName]) {
      map[baseName] = {
        name: baseName,
        sales: emp.sales,
        meta: meta,
        isManager: Boolean(emp.isManager),
        isAdm: Boolean(emp.isAdm),
        managerMeta: emp.isManager ? meta : undefined,
        stores: [emp.store]
      };
    } else {
      map[baseName].sales += emp.sales;
      map[baseName].meta += meta;
      if (emp.isManager) {
        map[baseName].isManager = true;
        map[baseName].managerMeta = map[baseName].meta;
      }
      if (emp.isAdm) {
        map[baseName].isAdm = true;
      }
      if (!map[baseName].stores.includes(emp.store)) {
        map[baseName].stores.push(emp.store);
      }
    }
  });

  return Object.values(map).map(emp => ({
    ...emp,
    store: emp.stores.join(' / ')
  }));
}

function findTopSeller(consolidatedEmployees) {
  let topSeller = null;
  let topPercentage = 0;

  consolidatedEmployees.forEach(emp => {
    if (emp.isManager || emp.isAdm) return;
    const pct = getPercentage(emp);
    if (pct > topPercentage) {
      topPercentage = pct;
      topSeller = emp;
    }
  });

  return topSeller;
}

const numberAnimations = new WeakMap();

function animateNumber(element, target, duration = 400) {
  if (!element) return;

  const pendingFrame = numberAnimations.get(element);
  if (pendingFrame !== undefined) {
    cancelAnimationFrame(pendingFrame);
    numberAnimations.delete(element);
  }

  const parsed = Number.parseInt(element.textContent, 10);
  const start = Number.isNaN(parsed) ? 0 : parsed;
  if (start === target) {
    element.textContent = target;
    return;
  }
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easeProgress = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(start + (target - start) * easeProgress);
    element.textContent = current;

    if (progress < 1) {
      numberAnimations.set(element, requestAnimationFrame(update));
    } else {
      element.textContent = target;
      numberAnimations.delete(element);
    }
  }

  numberAnimations.set(element, requestAnimationFrame(update));
}

function renderGeneralRanking(consolidated) {
  const sorted = [...consolidated].sort((a, b) => b.sales - a.sales);
  const tbody = document.getElementById('general-ranking');

  const rows = sorted.map((emp, index) => {
    const percentage = formatPct(getPercentage(emp));
    const role = getRole(emp);
    const badgeClass = getRoleBadgeClass(emp);

    let medal = '';
    if (index === 0) medal = '<span class="rank-medal" aria-label="1º Lugar">🥇</span>';
    else if (index === 1) medal = '<span class="rank-medal" aria-label="2º Lugar">🥈</span>';
    else if (index === 2) medal = '<span class="rank-medal" aria-label="3º Lugar">🥉</span>';

    return `
      <tr class="ranking-row-anim" style="animation-delay: ${index * 0.03}s">
        <td class="position"><span class="position-num">${index + 1}</span>${medal}</td>
        <td><strong>${emp.name}</strong></td>
        <td>${emp.store}</td>
        <td><span class="${badgeClass}">${role}</span></td>
        <td><strong>${emp.sales}</strong></td>
        <td>${percentage}%</td>
      </tr>
    `;
  });

  tbody.innerHTML = rows.join('');
}

let progressTimeoutId = null;

function renderStores(monthData) {
  const stores = {};
  const storeMetas = monthData.storeMetas || {};

  monthData.employees.forEach(emp => {
    if (!stores[emp.store]) stores[emp.store] = [];
    stores[emp.store].push(emp);
  });

  const container = document.getElementById('stores-container');

  const storeDataList = [];
  for (const [storeName, employees] of Object.entries(stores)) {
    const managers = employees.filter(e => e.isManager);
    const adms = employees.filter(e => e.isAdm);
    const sellers = employees.filter(e => !e.isManager && !e.isAdm).sort((a, b) => b.sales - a.sales);

    const totalSales = employees.reduce((sum, emp) => sum + emp.sales, 0);
    const storeMeta = storeMetas[storeName] || employees.reduce((sum, emp) => sum + getMeta(emp), 0);
    const percentageVal = storeMeta > 0 ? (totalSales / storeMeta) * 100 : 0;

    storeDataList.push({ storeName, managers, adms, sellers, totalSales, storeMeta, percentageVal });
  }

  storeDataList.sort((a, b) => b.percentageVal - a.percentageVal);

  const logoFiles = {
    'Honor': 'dompedro.png',
    'Realme': 'realme.png',
    'XV Prime': 'prime.png',
    'Kassouf': 'kassouf.png',
    'Premium': 'premium.png'
  };

  const cards = storeDataList.map((storeData, index) => {
    const { storeName, managers, adms, sellers, totalSales, percentageVal } = storeData;

    const percentage = percentageVal.toFixed(0);

    let storeClass = 'low';
    if (percentageVal >= 100) storeClass = 'high';
    else if (percentageVal >= 70) storeClass = 'medium';

    let medal = '';
    if (index === 0) medal = '🥇';
    else if (index === 1) medal = '🥈';
    else if (index === 2) medal = '🥉';

    const medalHtml = medal ? `<div class="store-medal">${medal}</div>` : '';
    const shortName = storeName.replace('Miplace ', '');
    const logoFile = logoFiles[shortName] || '';

    let html = `
      ${medalHtml}
      <div class="store-name">
        <div style="display: flex; align-items: center;">
          <div class="store-logo" style="background: none; overflow: hidden; display: flex; align-items: center; justify-content: center;">
            <img src="Img/${logoFile}" alt="${storeName}" width="36" height="36" style="width: 100%; height: 100%; object-fit: cover;">
          </div>
          <span class="store-name-text">${storeName}</span>
        </div>
        <span class="store-total ${storeClass}">${totalSales} vendas (${percentage}%)</span>
      </div>
    `;

    const renderMemberList = (title, list, itemClass) => {
      if (!list || list.length === 0) return '';
      let sectionHtml = `<h4>${title}</h4>`;
      list.forEach(item => {
        const pct = getPercentage(item);
        const badge = getBadgeClass(pct);
        sectionHtml += `
          <div class="${itemClass}">
            <span class="employee-name">${getBaseName(item.name)}</span>
            <span class="employee-sales">${item.sales} vendas (${formatPct(pct)}%)</span>
          </div>
          <div class="progress-bar"><div class="progress-fill ${badge}" data-width="${Math.min(pct, 100)}%" style="width: 0%"></div></div>
        `;
      });
      return sectionHtml;
    };

    html += renderMemberList('Gerente', managers, 'manager-item');
    html += renderMemberList('ADM', adms, 'adm-item');
    html += renderMemberList('Vendedores', sellers, 'seller-item');

    return `<div class="store-card store-card-anim" style="animation-delay: ${index * 0.05}s">${html}</div>`;
  });

  container.innerHTML = cards.join('');

  const activeStoreCount = storeDataList.length;
  const activeStoreLabel = activeStoreCount === 1 ? 'loja ativa' : 'lojas ativas';
  document.getElementById('activeStoreCount').textContent = `${activeStoreCount} ${activeStoreLabel}`;

  if (progressTimeoutId) clearTimeout(progressTimeoutId);
  progressTimeoutId = setTimeout(() => {
    progressTimeoutId = null;
    container.querySelectorAll('.progress-fill').forEach(fill => {
      fill.style.width = fill.getAttribute('data-width');
    });
  }, 40);
}

function updateUI() {
  const monthData = getCurrentData();

  const monthDisplayEl = document.getElementById('monthDisplay');
  if (monthDisplayEl) {
    monthDisplayEl.textContent = `${MONTH_NAMES[currentMonth]} ${currentYear}`;
    monthDisplayEl.classList.remove('month-anim');
    void monthDisplayEl.offsetWidth;
    monthDisplayEl.classList.add('month-anim');
  }

  updateMonthButtons();
  document.title = `Dashboard de Vendas - ${MONTH_NAMES[currentMonth]} ${currentYear}`;

  const consolidated = getConsolidatedEmployees(monthData.employees);
  const totalCollabEl = document.getElementById('totalCollaborators');
  animateNumber(totalCollabEl, consolidated.length, 350);

  const totalSales = monthData.employees.reduce((sum, emp) => sum + emp.sales, 0);
  const totalSalesEl = document.getElementById('totalSales');
  animateNumber(totalSalesEl, totalSales, 450);

  const topSeller = findTopSeller(consolidated);
  const topSellerEl = document.getElementById('topSeller');
  const topSellerSubEl = document.getElementById('topSellerSub');

  if (topSeller) {
    topSellerEl.textContent = topSeller.name;
    topSellerSubEl.textContent = `${formatPct(getPercentage(topSeller))}% da meta`;
    topSellerEl.classList.remove('pop-anim');
    void topSellerEl.offsetWidth;
    topSellerEl.classList.add('pop-anim');
  } else {
    topSellerEl.textContent = '-';
    topSellerSubEl.textContent = '';
    topSellerEl.classList.remove('pop-anim');
  }

  renderGeneralRanking(consolidated);
  renderStores(monthData);
}

function changeMonth(direction) {
  const months = getAvailableMonths();
  if (!months.length) return;
  const currentIndex = months.indexOf(currentMonth);

  let newMonth = currentMonth;
  if (direction === 'prev' && currentIndex > 0) {
    newMonth = months[currentIndex - 1];
  } else if (direction === 'next' && currentIndex < months.length - 1) {
    newMonth = months[currentIndex + 1];
  }

  if (newMonth !== currentMonth) {
    currentMonth = newMonth;
    updateUI();
  }
}

function goToMonth(monthNum) {
  const yearData = salesData[currentYear];
  if (!yearData || !yearData[monthNum]) return;
  currentMonth = monthNum;
  updateUI();
}

function updateMonthButtons() {
  const months = getAvailableMonths();
  if (!months.length) return;
  const currentIndex = months.indexOf(currentMonth);

  const prevBtn = document.getElementById('prevMonth');
  const nextBtn = document.getElementById('nextMonth');

  if (prevBtn) prevBtn.disabled = currentIndex <= 0;
  if (nextBtn) nextBtn.disabled = currentIndex >= months.length - 1;

  document.querySelectorAll('.nav-btn').forEach(btn => {
    const monthVal = Number(btn.dataset.month);
    btn.classList.toggle('active', monthVal === currentMonth);
  });
}

function setupMonthButtons() {
  const months = getAvailableMonths();
  if (!months.length) return;

  const nav = document.getElementById('nav-buttons');
  if (!nav) return;
  nav.innerHTML = '';

  const fragment = document.createDocumentFragment();

  months.forEach(m => {
    const btn = document.createElement('button');
    btn.className = 'nav-btn';
    btn.dataset.month = m;
    if (m === currentMonth) btn.classList.add('active');
    btn.textContent = MONTH_NAMES[m].substring(0, 3).toUpperCase();
    btn.title = MONTH_NAMES[m];
    btn.setAttribute('aria-label', `Visualizar dados de ${MONTH_NAMES[m]} de ${currentYear}`);
    btn.addEventListener('click', () => goToMonth(m));
    fragment.appendChild(btn);
  });

  nav.appendChild(fragment);
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('prevMonth')?.addEventListener('click', () => changeMonth('prev'));
  document.getElementById('nextMonth')?.addEventListener('click', () => changeMonth('next'));

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'ArrowLeft') changeMonth('prev');
    if (e.key === 'ArrowRight') changeMonth('next');
  });

  setupMonthButtons();
  updateUI();
});
