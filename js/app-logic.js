/*   js/app-logic.js - منطق التطبيق والحسابات */
/* ========================================================= */

const AppLogic = (() => {
    const CATEGORIES = {
        'طعام': { icon: 'fa-utensils', cssClass: 'cat-food', color: '#f59e0b', label: '🍔 طعام' },
        'مواصلات': { icon: 'fa-car', cssClass: 'cat-transport', color: '#3b82f6', label: '🚗 مواصلات' },
        'فواتير': { icon: 'fa-file-invoice', cssClass: 'cat-bills', color: '#ef4444', label: '📄 فواتير' },
        'ترفيه': { icon: 'fa-gamepad', cssClass: 'cat-entertainment', color: '#8b5cf6', label: '🎮 ترفيه' },
        'أخرى': { icon: 'fa-box-archive', cssClass: 'cat-other', color: '#64748b', label: '📦 أخرى' }
    };

    function createExpense(amount, category, date, description) {
        return {
            id: Date.now(),
            amount: parseFloat(amount),
            category,
            date,
            description: description.trim()
        };
    }

    function updateExpense(expense, amount, category, date, description) {
        return {
            ...expense,
            amount: parseFloat(amount),
            category,
            date,
            description: description.trim()
        };
    }

    function calculateTotal(expenses) {
        return expenses.reduce((total, expense) => total + Number(expense.amount || 0), 0);
    }

    function calculateRemaining(budget, total) {
        return budget - total;
    }

    function getTopCategory(expenses) {
        if (expenses.length === 0) return '—';
        const totals = getCategoryTotals(expenses);
        const topCat = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
        return topCat ? topCat[0] : '—';
    }

    function getCategoryTotals(expenses) {
        return expenses.reduce((acc, expense) => {
            acc[expense.category] = (acc[expense.category] || 0) + Number(expense.amount || 0);
            return acc;
        }, {});
    }

    function getCategoryDistribution(expenses) {
        const totals = getCategoryTotals(expenses);
        const entries = Object.entries(totals)
            .filter(([, value]) => value > 0)
            .sort((a, b) => b[1] - a[1]);
        const labels = entries.map(([label]) => label);
        const data = entries.map(([, value]) => value);
        const colors = labels.map(cat => getCategoryMeta(cat).color);
        return { labels, data, colors };
    }

    function getCategoryMeta(category) {
        if (CATEGORIES[category]) return CATEGORIES[category];
        const presets = [
            { words: ['صحه', 'صحة', 'دواء', 'طبيب', 'صيدلية'], icon: 'fa-heart-pulse', color: '#14b8a6' },
            { words: ['سفر', 'رحلة', 'طيران', 'فندق'], icon: 'fa-plane-departure', color: '#f97316' },
            { words: ['دراسه', 'دراسة', 'تعليم', 'جامعة', 'كتاب'], icon: 'fa-graduation-cap', color: '#8b5cf6' },
            { words: ['تسوق', 'ملابس', 'شراء'], icon: 'fa-bag-shopping', color: '#ec4899' },
            { words: ['بيت', 'منزل', 'ايجار', 'إيجار'], icon: 'fa-house', color: '#22c55e' },
            { words: ['قهوة', 'مطعم', 'اكل', 'أكل'], icon: 'fa-mug-hot', color: '#f59e0b' }
        ];
        const normalized = normalizeText(category);
        const preset = presets.find(item => item.words.some(word => normalized.includes(normalizeText(word))));
        return {
            icon: preset?.icon || 'fa-folder',
            cssClass: 'cat-custom',
            color: preset?.color || pickColor(category),
            label: category
        };
    }

    function getAllCategories(customCategories = []) {
        return [...new Set([...Object.keys(CATEGORIES), ...customCategories.filter(Boolean)])];
    }

    function searchExpenses(expenses, query) {
        if (!query.trim()) return expenses;
        const lowerQuery = normalizeText(query);
        return expenses.filter(exp =>
            normalizeText(exp.description).includes(lowerQuery) ||
            normalizeText(exp.category).includes(lowerQuery) ||
            String(exp.amount || '').includes(lowerQuery)
        );
    }

    function normalizeText(value) {
        return String(value || '')
            .toLowerCase()
            .replace(/[ًٌٍَُِّْـ]/g, '')
            .replace(/[أإآ]/g, 'ا')
            .replace(/ى/g, 'ي')
            .replace(/ة/g, 'ه')
            .trim();
    }

    function filterByCategory(expenses, category) {
        if (!category || category === 'الكل') return expenses;
        return expenses.filter(exp => exp.category === category);
    }

    function filterByMonth(expenses, month) {
        if (!month) return expenses;
        return expenses.filter(exp => String(exp.date || '').startsWith(month));
    }

    function filterByDateRange(expenses, fromDate, toDate) {
        if (!fromDate && !toDate) return expenses;
        return expenses.filter(exp => {
            const date = String(exp.date || '');
            if (fromDate && date < fromDate) return false;
            if (toDate && date > toDate) return false;
            return true;
        });
    }

    function sortByAmount(expenses, ascending = false) {
        return [...expenses].sort((a, b) =>
            ascending ? a.amount - b.amount : b.amount - a.amount
        );
    }

    function sortByDate(expenses, ascending = false) {
        return [...expenses].sort((a, b) =>
            ascending
                ? new Date(a.date) - new Date(b.date)
                : new Date(b.date) - new Date(a.date)
        );
    }

    function validateExpense(amount, category, date, description) {
        if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
            return { valid: false, message: 'يرجى إدخال مبلغ صحيح' };
        }
        if (!category) {
            return { valid: false, message: 'يرجى اختيار الفئة' };
        }
        if (!date) {
            return { valid: false, message: 'يرجى اختيار التاريخ' };
        }
        if (!description || !description.trim()) {
            return { valid: false, message: 'يرجى إدخال وصف للمصروف' };
        }
        return { valid: true, message: '' };
    }

    function exportToCSV(expenses) {
        const header = 'المعرف,المبلغ,الفئة,التاريخ,الوصف\n';
        const rows = expenses.map(exp =>
            `${exp.id},${exp.amount},${exp.category},${exp.date},"${String(exp.description).replaceAll('"', '""')}"`
        ).join('\n');
        return header + rows;
    }

    function getMonthlySummary(expenses) {
        if (expenses.length === 0) {
            return {
                total: 0,
                count: 0,
                average: 0,
                highest: null,
                busiestDay: '—'
            };
        }

        const total = calculateTotal(expenses);
        const highest = [...expenses].sort((a, b) => b.amount - a.amount)[0];
        const dayTotals = expenses.reduce((acc, expense) => {
            acc[expense.date] = (acc[expense.date] || 0) + expense.amount;
            return acc;
        }, {});
        const busiestDay = Object.entries(dayTotals).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

        return {
            total,
            count: expenses.length,
            average: total / expenses.length,
            highest,
            busiestDay
        };
    }

    function getDailyTotals(expenses) {
        return Object.entries(expenses.reduce((acc, expense) => {
            if (!expense.date) return acc;
            acc[expense.date] = (acc[expense.date] || 0) + Number(expense.amount || 0);
            return acc;
        }, {})).sort((a, b) => new Date(a[0]) - new Date(b[0]));
    }

    function getDashboardInsights(expenses) {
        const today = new Date();
        const todayKey = toDateKey(today);
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        const weekStartKey = toDateKey(weekStart);
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        const daysPassed = Math.max(1, today.getDate());
        const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        const currentMonthExpenses = expenses.filter(exp => String(exp.date || '').startsWith(todayKey.slice(0, 7)));
        const currentMonthTotal = calculateTotal(currentMonthExpenses);
        const activeDays = new Set(expenses.map(exp => exp.date).filter(Boolean)).size || 1;

        return {
            today: calculateTotal(expenses.filter(exp => exp.date === todayKey)),
            week: calculateTotal(expenses.filter(exp => String(exp.date || '') >= weekStartKey && String(exp.date || '') <= todayKey)),
            average: expenses.length ? calculateTotal(expenses) / activeDays : 0,
            forecast: currentMonthTotal ? (currentMonthTotal / daysPassed) * daysInMonth : 0
        };
    }

    function toDateKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function pickColor(value) {
        const colors = ['#06b6d4', '#22c55e', '#f97316', '#ec4899', '#8b5cf6', '#eab308', '#14b8a6', '#3b82f6'];
        const sum = String(value || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        return colors[sum % colors.length];
    }

    return {
        CATEGORIES,
        createExpense,
        updateExpense,
        calculateTotal,
        calculateRemaining,
        getTopCategory,
        getCategoryTotals,
        getCategoryDistribution,
        getCategoryMeta,
        getAllCategories,
        searchExpenses,
        filterByCategory,
        filterByMonth,
        filterByDateRange,
        sortByAmount,
        sortByDate,
        validateExpense,
        exportToCSV,
        getMonthlySummary,
        getDailyTotals,
        getDashboardInsights
    };
})();

/* ========================================================= */
/*   js/ai-service.js - مستشار مالي ذكي */
/* ========================================================= */

const AIService = (() => {
    const generalTips = [
        '💡 جرّب قاعدة 50/30/20: خصص 50% من دخلك للاحتياجات الأساسية، و30% للرغبات مثل المطاعم والترفيه، و20% للادخار أو سداد الديون.',
        '💰 تتبع مصاريفك يومياً يساعدك على تقليل الإنفاق العشوائي بنسبة 25%.',
        '📊 مقارنة مصاريفك الشهرية تساعدك على اكتشاف أنماط إنفاق غير ضرورية.',
        '🎯 وضع ميزانية محددة لكل فئة يمنعك من تجاوز الحد المالي.',
        '⏰ مراجعة اشتراكاتك الشهرية قد توفر عليك الكثير، خصوصاً الخدمات التي لا تستخدمها بانتظام.',
        '🛒 قبل كل عملية شراء، اسأل نفسك: هل أحتاج هذا حقاً أم أريده فقط؟',
        '📱 استخدم قاعدة 24 ساعة: انتظر يوماً كاملاً قبل شراء أي شيء غير ضروري.'
    ];

    const categoryAdvice = {
        'طعام': [
            '🍔 نلاحظ إنفاقاً عالياً على الطعام. جرّب التحضير المسبق للوجبات لتقليل الطلبات.',
            '🍕 حاول تقليل الطلب من المطاعم إلى مرتين أسبوعياً فقط.'
        ],
        'مواصلات': [
            '🚗 إنفاقك على المواصلات مرتفع. قارن بين السيارة، التاكسي، والمواصلات العامة.',
            '🚌 لو المشاوير قصيرة، المشي أو المواصلات العامة قد يوفران كثيراً.'
        ],
        'فواتير': [
            '📄 راجع الباقات والفواتير، أحياناً تغيير الباقة يوفر مبلغ ثابت شهرياً.',
            '💡 افصل الأجهزة غير المستخدمة لتقليل فاتورة الكهرباء.'
        ],
        'ترفيه': [
            '🎮 الترفيه مهم، لكن الأفضل تحدد له سقف أسبوعي واضح.',
            '🎬 جرّب الأنشطة المجانية أو منخفضة التكلفة بدل الاشتراكات والطلعات المتكررة.'
        ],
        'أخرى': [
            '📦 راجع مصاريف "أخرى" كل فترة حتى لا تتحول إلى صندوق إنفاق غير واضح.',
            '🧾 إذا تكررت مصاريف داخل "أخرى"، فكر بإضافة فئة مستقلة لها.'
        ]
    };

    const descriptionPatterns = [
        {
            name: 'المطاعم والقهوة',
            keywords: ['مطعم', 'مطاعم', 'قهوة', 'كافيه', 'كوفي', 'اكل', 'أكل', 'وجبة', 'غداء', 'عشاء', 'فطور', 'بيتزا', 'برجر'],
            advice: '☕ لاحظت مصاريف مرتبطة بالمطاعم أو القهوة. جرّب تحدد مبلغ أسبوعي لها أو تستبدل بعض الطلبات بتحضير بسيط من البيت.'
        },
        {
            name: 'المشتريات والتسوق',
            keywords: ['تسوق', 'شراء', 'ملابس', 'حذاء', 'اونلاين', 'أونلاين', 'متجر', 'سوق', 'طلبية', 'هدية'],
            advice: '🛍️ الوصف يشير لمصاريف تسوق. قبل الشراء، جرّب قاعدة 24 ساعة خصوصاً للأشياء غير الضرورية.'
        },
        {
            name: 'الاشتراكات',
            keywords: ['اشتراك', 'نتفلكس', 'netflix', 'spotify', 'سبوتفاي', 'يوتيوب', 'youtube', 'تطبيق', 'شهري', 'subscription'],
            advice: '🔁 عندك مصاريف تبدو كاشتراكات. راجعها شهرياً واحذف أي خدمة لم تستخدمها آخر 30 يوم.'
        },
        {
            name: 'المواصلات الفردية',
            keywords: ['تاكسي', 'اوبر', 'أوبر', 'uber', 'كريم', 'careem', 'بنزين', 'وقود', 'محطة', 'سيارة'],
            advice: '🚕 في الوصف مصاريف مواصلات فردية. لو تتكرر كثير، قارنها بتكلفة المواصلات العامة أو المشاوير المشتركة.'
        },
        {
            name: 'الفواتير والخدمات',
            keywords: ['فاتورة', 'كهرباء', 'ماء', 'انترنت', 'إنترنت', 'هاتف', 'جوال', 'اتصالات', 'شحن'],
            advice: '📄 تظهر مصاريف خدمات وفواتير. راجع الباقات والاستهلاك، أحياناً تغيير الباقة يوفر مبلغ ثابت كل شهر.'
        },
        {
            name: 'الصحة والدواء',
            keywords: ['دواء', 'صيدلية', 'طبيب', 'دكتور', 'عيادة', 'تحاليل', 'مستشفى', 'علاج'],
            advice: '💊 مصاريف الصحة مهمة. الأفضل تعمل لها فئة أو حد خاص حتى تكون أوضح في المتابعة.'
        }
    ];

    function analyzeAndAdvise(expenses, budget, categoryLimits = {}) {
        if (!expenses || expenses.length === 0) {
            return '🔍 لا توجد بيانات كافية للتحليل. ابدأ بتسجيل مصاريفك وسأقدم لك نصائح مخصصة. نصيحة عامة: ' + getRandomTip();
        }

        const total = AppLogic.calculateTotal(expenses);
        const topCategory = AppLogic.getTopCategory(expenses);
        const categoryTotals = AppLogic.getCategoryTotals(expenses);
        const topTotal = categoryTotals[topCategory] || 0;
        const topPercentage = total ? ((topTotal / total) * 100).toFixed(0) : 0;

        let analysis = `📈 تحليل مصاريفك:\n\n`;
        analysis += `📋 لديك ${expenses.length} مصروف بإجمالي ${total.toFixed(2)} شيكل.\n`;
        analysis += `🏆 الفئة الأعلى إنفاقاً: "${topCategory}" بنسبة ${topPercentage}% (${topTotal.toFixed(2)} شيكل).\n\n`;

        if (budget > 0) {
            const percentage = (total / budget) * 100;
            if (percentage >= 100) {
                analysis += `🚨 تجاوزت الميزانية بمقدار ${(total - budget).toFixed(2)} شيكل. قلل المصاريف غير الأساسية فوراً.\n\n`;
            } else if (percentage >= 80) {
                analysis += `⚠️ وصلت إلى ${percentage.toFixed(0)}% من الميزانية. راقب المصاريف القادمة بحذر.\n\n`;
            } else {
                analysis += `✅ ميزانيتك تحت السيطرة: استخدمت ${percentage.toFixed(0)}% من الميزانية.\n\n`;
            }
        }

        const limitAdvice = getLimitAdvice(categoryTotals, categoryLimits);
        if (limitAdvice) analysis += `🎯 حدود الفئات:\n${limitAdvice}\n\n`;

        const catAdvice = categoryAdvice[topCategory];
        if (catAdvice) {
            analysis += `💡 نصيحة مخصصة:\n${catAdvice[Math.floor(Math.random() * catAdvice.length)]}\n\n`;
        }

        const descriptionInsight = analyzeDescriptions(expenses);
        if (descriptionInsight) {
            analysis += `🔎 ملاحظة من الوصف:\n${descriptionInsight}\n\n`;
        }

        analysis += `📌 نصيحة عامة:\n${getRandomTip()}`;
        return analysis;
    }

    function getLimitAdvice(categoryTotals, categoryLimits) {
        const alerts = Object.entries(categoryLimits)
            .map(([category, limit]) => {
                const spent = categoryTotals[category] || 0;
                const percentage = limit > 0 ? (spent / limit) * 100 : 0;
                return { category, limit, spent, percentage };
            })
            .filter(item => item.limit > 0 && item.percentage >= 80)
            .sort((a, b) => b.percentage - a.percentage);

        if (alerts.length === 0) return '';
        const top = alerts[0];
        return `فئة "${top.category}" وصلت إلى ${top.percentage.toFixed(0)}% من حدها (${top.spent.toFixed(2)} من ${top.limit.toFixed(2)} شيكل).`;
    }

    function analyzeDescriptions(expenses) {
        const matches = descriptionPatterns.map(pattern => {
            const matchedExpenses = expenses.filter(expense => {
                const description = String(expense.description || '').toLowerCase();
                return pattern.keywords.some(keyword => description.includes(keyword.toLowerCase()));
            });

            return {
                ...pattern,
                count: matchedExpenses.length,
                total: matchedExpenses.reduce((sum, expense) => sum + expense.amount, 0)
            };
        }).filter(pattern => pattern.count > 0);

        if (matches.length === 0) {
            return 'اكتب وصفاً واضحاً مثل "قهوة"، "اشتراك"، "تاكسي" أو "فاتورة كهرباء" حتى أقدر أعطيك نصيحة أدق.';
        }

        const topMatch = matches.sort((a, b) => b.total - a.total)[0];
        return `${topMatch.advice}\nوجدت ${topMatch.count} مصروف/مصاريف ضمن "${topMatch.name}" بإجمالي ${topMatch.total.toFixed(2)} شيكل.`;
    }

    function getRandomTip() {
        return generalTips[Math.floor(Math.random() * generalTips.length)];
    }

    return {
        analyzeAndAdvise,
        getRandomTip
    };
})();
