(() => {
  const checklistKey = 'maohai-bistro-preparation-v1';
  const checklist = document.querySelector('#preparation-checklist');
  const checklistProgress = document.querySelector('#checklist-progress');
  const menuFilters = document.querySelector('.menu-filters');
  const menuCards = [...document.querySelectorAll('.menu-card')];
  const menuToggle = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('#primary-navigation');
  const reservationForm = document.querySelector('#reservation-form');
  const reservationSummary = document.querySelector('#reservation-summary');
  const summaryContent = document.querySelector('#summary-content');
  const copyButton = document.querySelector('#copy-reservation');
  const editButton = document.querySelector('#edit-reservation');
  const copyFeedback = document.querySelector('#copy-feedback');
  const dateInput = reservationForm.elements.date;
  let reservationMessage = '';

  const checklistInputs = [...checklist.querySelectorAll('input[type="checkbox"]')];

  function updateChecklistProgress(message) {
    const checkedCount = checklistInputs.filter((input) => input.checked).length;
    if (message) {
      checklistProgress.textContent = message;
    } else if (checkedCount === checklistInputs.length) {
      checklistProgress.textContent = `準備完成 ${checkedCount}/${checklistInputs.length}，歡迎隨時出發！`;
    } else {
      checklistProgress.textContent = `準備完成 ${checkedCount}/${checklistInputs.length}，慢慢準備也沒關係。`;
    }
  }

  try {
    const storedChecklist = localStorage.getItem(checklistKey);
    if (storedChecklist !== null) {
      const savedState = JSON.parse(storedChecklist);
      if (!savedState || typeof savedState !== 'object' || Array.isArray(savedState)) {
        throw new Error('檢查清單資料格式不正確。');
      }
      checklistInputs.forEach((input) => {
        input.checked = savedState[input.dataset.check] === true;
      });
    }
    updateChecklistProgress();
  } catch (error) {
    updateChecklistProgress('無法讀取或儲存行前清單，請確認瀏覽器儲存空間設定。');
    console.error('無法讀取行前檢查清單：', error);
  }

  checklist.addEventListener('change', (event) => {
    if (!event.target.matches('input[type="checkbox"]')) return;

    const currentState = Object.fromEntries(
      checklistInputs.map((input) => [input.dataset.check, input.checked])
    );

    try {
      localStorage.setItem(checklistKey, JSON.stringify(currentState));
      updateChecklistProgress();
    } catch (error) {
      updateChecklistProgress('勾選已更新，但瀏覽器未能儲存；重新整理後可能會清除。');
      console.error('無法儲存行前檢查清單：', error);
    }
  });

  menuFilters.addEventListener('click', (event) => {
    const selectedButton = event.target.closest('button[data-filter]');
    if (!selectedButton) return;

    const selectedCategory = selectedButton.dataset.filter;
    menuFilters.querySelectorAll('button[data-filter]').forEach((button) => {
      const isSelected = button === selectedButton;
      button.classList.toggle('is-active', isSelected);
      button.setAttribute('aria-pressed', String(isSelected));
    });

    menuCards.forEach((card) => {
      card.hidden = selectedCategory !== 'all' && card.dataset.category !== selectedCategory;
    });
  });

  function closeNavigation() {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', '開啟導覽選單');
    navigation.classList.remove('is-open');
  }

  menuToggle.addEventListener('click', () => {
    const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isExpanded));
    menuToggle.setAttribute('aria-label', isExpanded ? '開啟導覽選單' : '關閉導覽選單');
    navigation.classList.toggle('is-open', !isExpanded);
  });

  navigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeNavigation();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      closeNavigation();
      menuToggle.focus();
    }
  });

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  dateInput.min = localDateString(new Date());

  function addSummaryRow(label, value) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    row.className = 'summary-row';
    term.textContent = label;
    description.textContent = value;
    row.append(term, description);
    summaryContent.append(row);
  }

  reservationForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!reservationForm.reportValidity()) return;

    const formData = new FormData(reservationForm);
    const values = {
      '聯絡人稱呼': formData.get('name').trim(),
      '聯絡方式': formData.get('contact').trim(),
      '預計日期': formData.get('date'),
      '預計時段': formData.get('time'),
      '大人人數': formData.get('adults'),
      '同行毛孩數量': formData.get('pets'),
      '毛孩體型': formData.get('size'),
      '希望座位區': formData.get('area'),
      '特殊備註': formData.get('notes').trim() || '無'
    };

    reservationMessage = [
      '毛孩食光 Bistro 訂位需求（尚待店家確認）',
      ...Object.entries(values).map(([label, value]) => `${label}：${value}`)
    ].join('\n');

    summaryContent.replaceChildren();
    Object.entries(values).forEach(([label, value]) => addSummaryRow(label, value));
    reservationSummary.hidden = false;
    copyFeedback.textContent = '';
    reservationSummary.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  async function copyReservationMessage() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(reservationMessage);
      } else {
        const temporaryInput = document.createElement('textarea');
        temporaryInput.value = reservationMessage;
        temporaryInput.setAttribute('readonly', '');
        temporaryInput.style.position = 'fixed';
        temporaryInput.style.opacity = '0';
        document.body.append(temporaryInput);
        temporaryInput.select();
        const copied = document.execCommand('copy');
        temporaryInput.remove();
        if (!copied) throw new Error('瀏覽器未能複製訊息。');
      }
      copyFeedback.textContent = '已複製預約訊息，可以貼上並聯絡店家確認。';
    } catch (error) {
      copyFeedback.textContent = '無法自動複製，請手動選取並複製摘要內容。';
      console.error('複製預約訊息失敗：', error);
    }
  }

  copyButton.addEventListener('click', copyReservationMessage);
  editButton.addEventListener('click', () => {
    reservationSummary.hidden = true;
    copyFeedback.textContent = '';
    reservationForm.querySelector('input[name="name"]').focus();
    reservationForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
})();
