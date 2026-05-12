/*   js/storage.js — وحدة التخزين المحلي (LocalStorage)       */
/* ========================================================= */

/**
 * وحدة التعامل مع التخزين المحلي
 * توفر دوال لحفظ واسترجاع البيانات من LocalStorage
 */
const Storage = (() => {
    // مفاتيح التخزين
    const KEYS = {
        EXPENSES: 'smartExpense_expenses',
        BUDGET: 'smartExpense_budget',
        THEME: 'smartExpense_theme',
        CUSTOM_CATEGORIES: 'smartExpense_custom_categories',
        CATEGORY_LIMITS: 'smartExpense_category_limits'
    };

    /**
     * حفظ البيانات في LocalStorage
     * @param {string} key - مفتاح التخزين
     * @param {*} data - البيانات المراد حفظها
     */
    function save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (e) {
            console.error('خطأ في حفظ البيانات:', e);
        }
    }

    /**
     * استرجاع البيانات من LocalStorage
     * @param {string} key - مفتاح التخزين
     * @param {*} defaultValue - القيمة الافتراضية إن لم تكن هناك بيانات
     * @returns {*} البيانات المسترجعة
     */
    function load(key, defaultValue = null) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : defaultValue;
        } catch (e) {
            console.error('خطأ في استرجاع البيانات:', e);
            return defaultValue;
        }
    }

    /**
     * حفظ قائمة المصروفات
     * @param {Array} expenses - مصفوفة المصروفات
     */
    function saveExpenses(expenses) {
        save(KEYS.EXPENSES, expenses);
    }

    /**
     * استرجاع قائمة المصروفات
     * @returns {Array} مصفوفة المصروفات
     */
    function loadExpenses() {
        return load(KEYS.EXPENSES, []);
    }

    /**
     * حفظ الميزانية الشهرية
     * @param {number} budget - قيمة الميزانية
     */
    function saveBudget(budget) {
        save(KEYS.BUDGET, budget);
    }

    /**
     * استرجاع الميزانية الشهرية
     * @returns {number} قيمة الميزانية
     */
    function loadBudget() {
        return load(KEYS.BUDGET, 0);
    }

    function saveTheme(theme) {
        save(KEYS.THEME, theme);
    }

    function loadTheme() {
        return load(KEYS.THEME, 'dark');
    }

    function saveCustomCategories(categories) {
        save(KEYS.CUSTOM_CATEGORIES, categories);
    }

    function loadCustomCategories() {
        return load(KEYS.CUSTOM_CATEGORIES, []);
    }

    function saveCategoryLimits(limits) {
        save(KEYS.CATEGORY_LIMITS, limits);
    }

    function loadCategoryLimits() {
        return load(KEYS.CATEGORY_LIMITS, {});
    }

    function exportAll() {
        return {
            expenses: loadExpenses(),
            budget: loadBudget(),
            theme: loadTheme(),
            customCategories: loadCustomCategories(),
            categoryLimits: loadCategoryLimits()
        };
    }

    function importAll(data) {
        if (Array.isArray(data.expenses)) saveExpenses(data.expenses);
        if (typeof data.budget === 'number') saveBudget(data.budget);
        if (typeof data.theme === 'string') saveTheme(data.theme);
        if (Array.isArray(data.customCategories)) saveCustomCategories(data.customCategories);
        if (data.categoryLimits && typeof data.categoryLimits === 'object') saveCategoryLimits(data.categoryLimits);
    }

    function clearAll() {
        Object.values(KEYS).forEach(key => localStorage.removeItem(key));
    }

    // إرجاع الواجهة العامة
    return {
        saveExpenses,
        loadExpenses,
        saveBudget,
        loadBudget,
        saveTheme,
        loadTheme,
        saveCustomCategories,
        loadCustomCategories,
        saveCategoryLimits,
        loadCategoryLimits,
        exportAll,
        importAll,
        clearAll
    };
})();


/* ========================================================= */
