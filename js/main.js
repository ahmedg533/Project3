/*   js/main.js - التحكم الرئيسي */
/* ========================================================= */

const AppMain = (() => {
    let expenses = [];
    let budget = 0;
    let customCategories = [];
    let categoryLimits = {};
    let currentSort = null;
    let sortAscending = false;
    let currentTheme = 'dark';
    let editingExpenseId = null;

    function init() {
        expenses = Storage.loadExpenses();
        budget = Storage.loadBudget();
        customCategories = Storage.loadCustomCategories();
        categoryLimits = Storage.loadCategoryLimits();
        currentTheme = Storage.loadTheme();

        applyTheme(currentTheme);
        document.getElementById('expDate').value = new Date().toISOString().split('T')[0];
        renderCategoryOptions();
        bindEvents();
        refreshUI();
    }

    function bindEvents() {
        document.getElementById('expenseForm').addEventListener('submit', handleSaveExpense);
        document.getElementById('btnCancelEdit').addEventListener('click', cancelEdit);
        document.getElementById('btnSetBudget').addEventListener('click', handleSetBudget);
        document.getElementById('searchInput').addEventListener('input', refreshUI);
        document.getElementById('btnSearch').addEventListener('click', refreshUI);
        document.getElementById('btnClearSearch').addEventListener('click', handleClearFilters);
        document.getElementById('btnRefresh').addEventListener('click', () => handleRefreshData(true));
        document.getElementById('filterCategory').addEventListener('change', refreshUI);
        document.getElementById('filterCategory').addEventListener('input', refreshUI);
        document.getElementById('monthFilter').addEventListener('change', refreshUI);
        document.getElementById('monthFilter').addEventListener('input', refreshUI);
        document.getElementById('sortAmount').addEventListener('click', () => handleSort('amount'));
        document.getElementById('sortDate').addEventListener('click', () => handleSort('date'));
        document.getElementById('btnExport').addEventListener('click', handleExportCSV);
        document.getElementById('btnExportJson').addEventListener('click', handleExportJSON);
        document.getElementById('btnImportJson').addEventListener('click', () => document.getElementById('importJsonInput').click());
        document.getElementById('importJsonInput').addEventListener('change', handleImportJSON);
        document.getElementById('btnClearAll').addEventListener('click', handleClearAll);
        document.getElementById('btnAiAdvice').addEventListener('click', handleAIAdvice);
        document.getElementById('themeToggle').addEventListener('click', handleThemeToggle);
        document.getElementById('btnAddCategory').addEventListener('click', handleAddCategory);
        document.getElementById('btnSetCategoryLimit').addEventListener('click', handleSetCategoryLimit);
        document.getElementById('budgetInput').addEventListener('keypress', e => {
            if (e.key === 'Enter') handleSetBudget();
        });
        document.getElementById('newCategoryInput').addEventListener('keypress', e => {
            if (e.key === 'Enter') handleAddCategory();
        });
    }

    function refreshUI() {
        const visibleExpenses = getVisibleExpenses();
        const total = AppLogic.calculateTotal(visibleExpenses);
        const remaining = AppLogic.calculateRemaining(budget, total);
        const topCategory = AppLogic.getTopCategory(visibleExpenses);
        const categories = AppLogic.getAllCategories(customCategories);

        UIRender.renderStats(total, remaining, topCategory, AppLogic.getDashboardInsights(visibleExpenses));
        UIRender.renderBudgetProgress(budget, total);
        UIRender.renderExpenses(visibleExpenses);
        UIRender.renderMonthlySummary(AppLogic.getMonthlySummary(visibleExpenses));
        UIRender.renderCategoryLimits(categories, categoryLimits, AppLogic.getCategoryTotals(visibleExpenses));
        UIRender.renderChart(visibleExpenses);
    }

    function getVisibleExpenses() {
        const query = document.getElementById('searchInput').value;
        const category = document.getElementById('filterCategory').value;
        const month = document.getElementById('monthFilter').value;

        let filtered = [...expenses];
        filtered = AppLogic.searchExpenses(filtered, query);
        filtered = AppLogic.filterByCategory(filtered, category);
        filtered = AppLogic.filterByMonth(filtered, month);

        if (currentSort === 'amount') filtered = AppLogic.sortByAmount(filtered, sortAscending);
        else filtered = AppLogic.sortByDate(filtered, currentSort === 'date' ? sortAscending : false);

        return filtered;
    }

    function renderCategoryOptions() {
        const categories = AppLogic.getAllCategories(customCategories);
        const expCategory = document.getElementById('expCategory');
        const filterCategory = document.getElementById('filterCategory');
        const limitCategory = document.getElementById('limitCategory');
        const selectedExpenseCategory = expCategory.value;
        const selectedFilterCategory = filterCategory.value;
        const selectedLimitCategory = limitCategory.value;

        expCategory.innerHTML = '<option value="">اختر الفئة...</option>' + categories.map(optionHTML).join('');
        filterCategory.innerHTML = '<option value="الكل">كل الفئات</option>' + categories.map(optionHTML).join('');
        limitCategory.innerHTML = categories.map(optionHTML).join('');

        if (!selectedExpenseCategory || categories.includes(selectedExpenseCategory)) {
            expCategory.value = selectedExpenseCategory;
        }
        if (!selectedFilterCategory || selectedFilterCategory === 'الكل' || categories.includes(selectedFilterCategory)) {
            filterCategory.value = selectedFilterCategory || 'الكل';
        }
        if (categories.includes(selectedLimitCategory)) {
            limitCategory.value = selectedLimitCategory;
        }
    }

    function optionHTML(category) {
        const meta = AppLogic.getCategoryMeta(category);
        return `<option value="${category}">${meta.label || category}</option>`;
    }

    function handleSaveExpense(e) {
        e.preventDefault();
        const amount = document.getElementById('expAmount').value;
        const category = document.getElementById('expCategory').value;
        const date = document.getElementById('expDate').value;
        const description = document.getElementById('expDesc').value;
        const validation = AppLogic.validateExpense(amount, category, date, description);

        if (!validation.valid) {
            UIRender.showToast(validation.message, 'error');
            return;
        }

        if (editingExpenseId) {
            expenses = expenses.map(expense =>
                expense.id === editingExpenseId
                    ? AppLogic.updateExpense(expense, amount, category, date, description)
                    : expense
            );
            UIRender.showToast('تم تعديل المصروف بنجاح', 'success');
        } else {
            expenses.push(AppLogic.createExpense(amount, category, date, description));
            UIRender.showToast(`تم إضافة مصروف بمبلغ ${parseFloat(amount).toFixed(2)} ₪`, 'success');
        }

        Storage.saveExpenses(expenses);
        expenses = Storage.loadExpenses();
        resetListControls(date.slice(0, 7));
        cancelEdit(false);
        handleRefreshData(false, date.slice(0, 7));
        showLimitWarning(category);
    }

    function editExpense(id) {
        const expense = expenses.find(item => item.id === id);
        if (!expense) return;
        editingExpenseId = id;
        document.getElementById('expAmount').value = expense.amount;
        document.getElementById('expCategory').value = expense.category;
        document.getElementById('expDate').value = expense.date;
        document.getElementById('expDesc').value = expense.description;
        document.getElementById('formTitleText').textContent = 'تعديل المصروف';
        document.getElementById('btnSaveExpenseText').textContent = 'حفظ التعديل';
        document.getElementById('btnCancelEdit').style.display = 'inline-flex';
        document.getElementById('expenseForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function cancelEdit(showMessage = true) {
        editingExpenseId = null;
        UIRender.clearForm();
        document.getElementById('expDate').value = new Date().toISOString().split('T')[0];
        document.getElementById('formTitleText').textContent = 'إضافة مصروف جديد';
        document.getElementById('btnSaveExpenseText').textContent = 'إضافة المصروف';
        document.getElementById('btnCancelEdit').style.display = 'none';
        if (showMessage) UIRender.showToast('تم إلغاء التعديل', 'info');
    }

    function deleteExpense(id) {
        const expense = expenses.find(e => e.id === id);
        if (!expense || !confirm(`حذف المصروف "${expense.description}"؟`)) return;
        expenses = expenses.filter(e => e.id !== id);
        Storage.saveExpenses(expenses);
        refreshUI();
        UIRender.showToast('تم حذف المصروف', 'info');
    }

    function handleSetBudget() {
        const input = document.getElementById('budgetInput');
        const value = parseFloat(input.value);
        if (!value || isNaN(value) || value <= 0) {
            UIRender.showToast('يرجى إدخال مبلغ ميزانية صحيح', 'error');
            return;
        }
        budget = value;
        Storage.saveBudget(budget);
        refreshUI();
        UIRender.showToast(`تم تعيين الميزانية الشهرية: ${budget.toFixed(2)} ₪`, 'success');
    }

    function handleAddCategory() {
        const input = document.getElementById('newCategoryInput');
        const category = input.value.trim();
        const exists = AppLogic.getAllCategories(customCategories).includes(category);

        if (!category) {
            UIRender.showToast('اكتب اسم الفئة أولاً', 'error');
            return;
        }
        if (exists) {
            UIRender.showToast('هذه الفئة موجودة مسبقاً', 'warning');
            return;
        }

        customCategories.push(category);
        Storage.saveCustomCategories(customCategories);
        input.value = '';
        renderCategoryOptions();
        refreshUI();
        UIRender.showToast(`تمت إضافة فئة "${category}"`, 'success');
    }

    function handleSetCategoryLimit() {
        const category = document.getElementById('limitCategory').value;
        const value = parseFloat(document.getElementById('limitAmount').value);
        if (!category || !value || value <= 0) {
            UIRender.showToast('اختر فئة وأدخل حداً صحيحاً', 'error');
            return;
        }
        categoryLimits[category] = value;
        Storage.saveCategoryLimits(categoryLimits);
        document.getElementById('limitAmount').value = '';
        refreshUI();
        UIRender.showToast(`تم تعيين حد "${category}"`, 'success');
    }

    function removeCategoryLimit(category) {
        delete categoryLimits[category];
        Storage.saveCategoryLimits(categoryLimits);
        refreshUI();
        UIRender.showToast('تم حذف حد الفئة', 'info');
    }

    function showLimitWarning(category) {
        const limit = categoryLimits[category];
        if (!limit) return;
        const month = document.getElementById('monthFilter').value;
        const spent = AppLogic.calculateTotal(
            AppLogic.filterByCategory(AppLogic.filterByMonth(expenses, month), category)
        );
        const percentage = (spent / limit) * 100;
        if (percentage >= 100) UIRender.showToast(`تجاوزت حد فئة "${category}"`, 'warning');
        else if (percentage >= 80) UIRender.showToast(`اقتربت من حد فئة "${category}"`, 'warning');
    }

    function handleSort(field) {
        if (currentSort === field) sortAscending = !sortAscending;
        else {
            currentSort = field;
            sortAscending = false;
        }
        document.getElementById('sortAmount').classList.toggle('active', currentSort === 'amount');
        document.getElementById('sortDate').classList.toggle('active', currentSort === 'date');
        refreshUI();
    }

    function handleClearFilters() {
        resetListControls('');
        refreshUI();
        UIRender.showToast('تم مسح البحث والفلاتر', 'info');
    }

    function handleRefreshData(reloadPage = false, monthValue = '') {
        if (reloadPage) {
            window.location.reload();
            return;
        }
        expenses = Storage.loadExpenses();
        budget = Storage.loadBudget();
        customCategories = Storage.loadCustomCategories();
        categoryLimits = Storage.loadCategoryLimits();
        renderCategoryOptions();
        resetListControls(monthValue);
        refreshUI();
        if (!monthValue) UIRender.showToast('تم تحديث القائمة', 'success');
    }

    function resetListControls(monthValue = '') {
        document.getElementById('searchInput').value = '';
        document.getElementById('filterCategory').value = 'الكل';
        document.getElementById('monthFilter').value = monthValue;
        currentSort = null;
        sortAscending = false;
        document.getElementById('sortAmount').classList.remove('active');
        document.getElementById('sortDate').classList.remove('active');
    }

    function handleExportCSV() {
        const data = getVisibleExpenses();
        if (data.length === 0) {
            UIRender.showToast('لا توجد بيانات للتصدير', 'warning');
            return;
        }
        downloadText(`smart-expense-${today()}.csv`, '\uFEFF' + AppLogic.exportToCSV(data), 'text/csv;charset=utf-8;');
        UIRender.showToast('تم تصدير CSV بنجاح', 'success');
    }

    function handleExportJSON() {
        const data = JSON.stringify(Storage.exportAll(), null, 2);
        downloadText(`smart-expense-backup-${today()}.json`, data, 'application/json;charset=utf-8;');
        UIRender.showToast('تم حفظ نسخة احتياطية JSON', 'success');
    }

    function handleImportJSON(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const data = JSON.parse(reader.result);
                Storage.importAll(data);
                expenses = Storage.loadExpenses();
                budget = Storage.loadBudget();
                customCategories = Storage.loadCustomCategories();
                categoryLimits = Storage.loadCategoryLimits();
                currentTheme = Storage.loadTheme();
                applyTheme(currentTheme);
                renderCategoryOptions();
                refreshUI();
                UIRender.showToast('تم استيراد النسخة الاحتياطية', 'success');
            } catch {
                UIRender.showToast('ملف JSON غير صالح', 'error');
            }
            event.target.value = '';
        };
        reader.readAsText(file);
    }

    function handleClearAll() {
        if (!confirm('هل أنت متأكد؟ سيتم حذف كل المصاريف والإعدادات من هذا المتصفح.')) return;
        Storage.clearAll();
        expenses = [];
        budget = 0;
        customCategories = [];
        categoryLimits = {};
        currentTheme = 'dark';
        applyTheme(currentTheme);
        renderCategoryOptions();
        refreshUI();
        UIRender.showToast('تم مسح كل البيانات', 'info');
    }

    function handleAIAdvice() {
        const advice = AIService.analyzeAndAdvise(getVisibleExpenses(), budget, categoryLimits);
        UIRender.renderAIAdvice(advice);
        UIRender.showToast('تم تحليل مصاريفك وتقديم نصيحة ذكية', 'info');
    }

    function applyTheme(theme) {
        const isLight = theme === 'light';
        const toggle = document.getElementById('themeToggle');
        document.body.classList.toggle('light-mode', isLight);
        if (toggle) {
            toggle.innerHTML = isLight
                ? '<i class="fas fa-sun"></i><span>Light</span>'
                : '<i class="fas fa-moon"></i><span>Dark</span>';
            toggle.setAttribute('aria-label', isLight ? 'تفعيل الوضع الداكن' : 'تفعيل الوضع الفاتح');
        }
    }

    function handleThemeToggle() {
        currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
        Storage.saveTheme(currentTheme);
        applyTheme(currentTheme);
    }

    function downloadText(filename, content, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    }

    function today() {
        return new Date().toISOString().split('T')[0];
    }

    return {
        init,
        editExpense,
        deleteExpense,
        removeCategoryLimit
    };
})();

window.AppMain = AppMain;

document.addEventListener('DOMContentLoaded', () => {
    AppMain.init();
});
