let currentYear = 2026;
let currentMonth = 5;

function getCurrentData() {
  const yearData = salesData[currentYear];
  const monthData = yearData ? yearData[currentMonth] : null;
  return monthData || { employees: [] };
}

function getMeta(employee) {
  return employee.isManager ? employee.managerMeta : employee.meta;
}

function getRole(employee) {
  if (employee.isManager) return 'Gerente';
  if (employee.isAdm) return 'ADM';
  return 'Vendedor';
}

function getRoleBadgeClass(employee) {
  if (employee.isManager) return 'badge-manager';
  if (employee.isAdm) return 'badge-adm';
  return '';
}

function getPercentage(employee) {
  const meta = getMeta(employee);
  if (!meta || meta === 0) return '0.0';
  return ((employee.sales / meta) * 100).toFixed(1);
}

function getBadgeClass(percentage) {
  if (percentage >= 100) return 'high';
  if (percentage >= 50) return 'medium';
  return 'low';
}

function findTopSeller(employees) {
  let topSeller = null;
  let topPercentage = 0;

  employees.forEach(emp => {
    if (emp.isManager) return;
    const pct = parseFloat(getPercentage(emp));
    if (pct > topPercentage) {
      topPercentage = pct;
      topSeller = emp;
    }
  });

  return topSeller;
}

function renderGeneralRanking() {
  const monthData = getCurrentData();
  const allEmployees = [...monthData.employees];
  const suffixes = ['_K', '_P', '_R'];
  const vendorMap = {};

  allEmployees.forEach(emp => {
    let baseName = emp.name;
    let isMerged = false;

    for (const suffix of suffixes) {
      if (emp.name.endsWith(suffix)) {
        baseName = emp.name.slice(0, -suffix.length);
        isMerged = true;
        break;
      }
    }

    if (isMerged) {
      if (!vendorMap[baseName]) {
        vendorMap[baseName] = {
          name: baseName,
          sales: emp.sales,
          meta: emp.meta,
          store: emp.store,
          isManager: emp.isManager,
          isAdm: emp.isAdm
        };
      } else {
        vendorMap[baseName].sales += emp.sales;
        vendorMap[baseName].meta += emp.meta;
        if (!vendorMap[baseName].store.includes(emp.store)) {
          vendorMap[baseName].store += `/${emp.store}`;
        }
      }
    } else {
      if (vendorMap[emp.name]) {
        vendorMap[emp.name].sales += emp.sales;
        vendorMap[emp.name].meta += emp.meta;
        if (!vendorMap[emp.name].store.includes(emp.store)) {
          vendorMap[emp.name].store += `/${emp.store}`;
        }
      } else {
        vendorMap[emp.name] = { ...emp };
      }
    }
  });

  const mergedList = Object.values(vendorMap);
  const sorted = mergedList.sort((a, b) => b.sales - a.sales);
  const tbody = document.getElementById('general-ranking');
  tbody.innerHTML = '';

  sorted.forEach((emp, index) => {
    const percentage = getPercentage(emp);
    const role = getRole(emp);
    const badgeClass = getRoleBadgeClass(emp);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="position">${index + 1}</td>
      <td>${emp.name}${badgeClass ? `<span class="${badgeClass}">${role}</span>` : ''}</td>
      <td>${emp.store}</td>
      <td>${role}</td>
      <td>${emp.sales}</td>
      <td>${percentage}%</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderStores() {
  const monthData = getCurrentData();
  const stores = {};
  const storeMetas = monthData.storeMetas || {};

  monthData.employees.forEach(emp => {
    if (!stores[emp.store]) stores[emp.store] = [];
    stores[emp.store].push(emp);
  });

  const container = document.getElementById('stores-container');
  container.innerHTML = '';

  const storeDataList = [];
  for (const [storeName, employees] of Object.entries(stores)) {
    const managers = employees.filter(e => e.isManager);
    const adms = employees.filter(e => e.isAdm);
    const sellers = employees.filter(e => !e.isManager && !e.isAdm).sort((a, b) => b.sales - a.sales);

    const totalSales = employees.reduce((sum, emp) => sum + emp.sales, 0);
    const storeMeta = storeMetas[storeName] || employees.reduce((sum, emp) => sum + getMeta(emp), 0);
    const percentageVal = storeMeta > 0 ? (totalSales / storeMeta) * 100 : 0;

    storeDataList.push({ storeName, employees, managers, adms, sellers, totalSales, storeMeta, percentageVal });
  }

  storeDataList.sort((a, b) => b.percentageVal - a.percentageVal);

  storeDataList.forEach((storeData, index) => {
    const { storeName, managers, adms, sellers, totalSales, percentageVal } = storeData;
    const storeDiv = document.createElement('div');
    storeDiv.className = 'store-card';
    storeDiv.style.animationDelay = `${index * 0.1}s`;

    const percentage = percentageVal.toFixed(0);

    let storeClass = 'low';
    if (percentageVal >= 100) {
      storeClass = 'high';
    } else if (percentageVal >= 70) {
      storeClass = 'medium';
    }

    let medal = '';
    if (index === 0) medal = '🥇';
    else if (index === 1) medal = '🥈';
    else if (index === 2) medal = '🥉';

    let medalHtml = medal ? `<div class="store-medal">${medal}</div>` : '';

    const shortName = storeName.replace('Miplace ', '');
    const logoFile = {
      'Honor': 'dompedro.png',
      'Realme': 'realme.png',
      'XV Prime': 'prime.png',
      'Kassouf': 'kassouf.png',
      'Premium': 'premium.png'
    }[shortName] || '';

    let html = `
      ${medalHtml}
      <div class="store-name">
        <div style="display: flex; align-items: center;">
          <div class="store-logo" style="background: none; overflow: hidden; display: flex; align-items: center; justify-content: center;">
            <img src="Img/${logoFile}" alt="${storeName}" style="width: 100%; height: 100%; object-fit: cover;">
          </div>
          <span class="store-name-text">${storeName}</span>
        </div>
        <span class="store-total ${storeClass}">${totalSales} vendas (${percentage}%)</span>
      </div>
    `;

    if (managers.length > 0) {
      html += `<h4>Gerente</h4>`;
      managers.forEach(m => {
        const pct = getPercentage(m);
        const badge = getBadgeClass(pct);
        html += `
          <div class="manager-item">
            <span class="employee-name">${m.name}</span>
            <span class="employee-sales">${m.sales} vendas (${pct}%)</span>
          </div>
          <div class="progress-bar"><div class="progress-fill ${badge}" data-width="${Math.min(pct, 100)}%" style="width: 0%"></div></div>
        `;
      });
    }

    if (adms.length > 0) {
      html += `<h4>ADM</h4>`;
      adms.forEach(a => {
        const pct = getPercentage(a);
        const badge = getBadgeClass(pct);
        html += `
          <div class="adm-item">
            <span class="employee-name">${a.name}</span>
            <span class="employee-sales">${a.sales} vendas (${pct}%)</span>
          </div>
          <div class="progress-bar"><div class="progress-fill ${badge}" data-width="${Math.min(pct, 100)}%" style="width: 0%"></div></div>
        `;
      });
    }

    if (sellers.length > 0) {
      html += `<h4>Vendedores</h4>`;
      sellers.forEach(s => {
        const pct = getPercentage(s);
        const badge = getBadgeClass(pct);
        html += `
          <div class="seller-item">
            <span class="employee-name">${s.name}</span>
            <span class="employee-sales">${s.sales} vendas (${pct}%)</span>
          </div>
          <div class="progress-bar"><div class="progress-fill ${badge}" data-width="${Math.min(pct, 100)}%" style="width: 0%"></div></div>
        `;
      });
    }

    storeDiv.innerHTML = html;
    container.appendChild(storeDiv);
  });

  setTimeout(() => {
    container.querySelectorAll('.progress-fill').forEach(fill => {
      fill.style.width = fill.getAttribute('data-width');
    });
  }, 100);
}

function updateUI() {
  const monthData = getCurrentData();
  const monthNames = ['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  document.getElementById('monthDisplay').textContent = `${monthNames[currentMonth]} ${currentYear}`;
  updateMonthButtons();
  document.title = `Desempenho de Vendas - ${monthNames[currentMonth]} ${currentYear}`;

  const suffixes = ['_K', '_P', '_R'];
  const uniqueCollab = new Set();
  monthData.employees.forEach(emp => {
    let name = emp.name;
    for (const suffix of suffixes) {
      if (name.endsWith(suffix)) {
        name = name.slice(0, -suffix.length);
        break;
      }
    }
    uniqueCollab.add(name);
  });
  document.getElementById('totalCollaborators').textContent = uniqueCollab.size;

  const totalSales = monthData.employees.reduce((sum, emp) => sum + emp.sales, 0);
  document.getElementById('totalSales').textContent = totalSales;

  const topSeller = findTopSeller(monthData.employees);
  const topSellerEl = document.getElementById('topSeller');
  const topSellerSubEl = document.getElementById('topSellerSub');

  if (topSeller) {
    let displayName = topSeller.name;
    for (const suffix of suffixes) {
      if (displayName.endsWith(suffix)) {
        displayName = displayName.slice(0, -suffix.length);
        break;
      }
    }
    topSellerEl.textContent = displayName;
    topSellerSubEl.textContent = `${getPercentage(topSeller)}% da meta`;
    topSellerEl.classList.add('firework-highlight');
  } else {
    topSellerEl.textContent = '-';
    topSellerSubEl.textContent = '';
    topSellerEl.classList.remove('firework-highlight');
  }

  renderGeneralRanking();
  renderStores();
}

function changeMonth(direction) {
  const yearData = salesData[currentYear];
  if (!yearData) return;
  const months = Object.keys(yearData).map(Number).sort((a, b) => a - b);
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
  const yearData = salesData[currentYear];
  if (!yearData) return;
  const months = Object.keys(yearData).map(Number).sort((a, b) => a - b);
  const currentIndex = months.indexOf(currentMonth);

  const prevBtn = document.getElementById('prevMonth');
  const nextBtn = document.getElementById('nextMonth');

  prevBtn.disabled = currentIndex <= 0;
  nextBtn.disabled = currentIndex >= months.length - 1;
}

function setupMonthButtons() {
  const yearData = salesData[currentYear];
  if (!yearData) return;
  const months = Object.keys(yearData).map(Number).sort((a, b) => a - b);
  const monthNames = ['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  const nav = document.getElementById('nav-buttons');
  if (!nav) return;
  nav.innerHTML = '';

  months.forEach((m, idx) => {
    const btn = document.createElement('button');
    btn.className = 'nav-btn';
    if (m === currentMonth) btn.classList.add('active');
    btn.textContent = monthNames[m].substring(0, 3).toUpperCase();
    btn.title = monthNames[m];
    btn.addEventListener('click', () => goToMonth(m));
    nav.appendChild(btn);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('prevMonth').addEventListener('click', () => changeMonth('prev'));
  document.getElementById('nextMonth').addEventListener('click', () => changeMonth('next'));
  const yearData = salesData[currentYear];
  if (yearData) {
    const months = Object.keys(yearData).map(Number).sort((a, b) => a - b);
    currentMonth = months[months.length - 1];
  }
  updateUI();
  setupMonthButtons();
});
