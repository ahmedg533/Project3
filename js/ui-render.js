/*   js/ui-render.js - تحديث واجهة المستخدم */
/* ========================================================= */

const UIRender = (() => {
    let pieChart = null;
    let dailyChart = null;
    const currency = value => `${Number(value || 0).toFixed(2)} ₪`;

    function renderStats(total, remaining, topCategory, insights = {}) {
        document.getElementById('totalExpenses').textContent = currency(total);
        document.getElementById('remainingBudget').textContent =
            remaining >= 0 ? currency(remaining) : `(${currency(Math.abs(remaining))})`;
        document.getElementById('remainingBudget').style.color =
            remaining < 0 ? '#ef4444' : remaining < total * 0.2 ? '#f59e0b' : '#10b981';
        document.getElementById('topCategory').textContent = topCategory;
        document.getElementById('todayExpenses').textContent = currency(insights.today);
        document.getElementById('weekExpenses').textContent = currency(insights.week);
        document.getElementById('dailyAverage').textContent = currency(insights.average);
        document.getElementById('monthForecast').textContent = currency(insights.forecast);
    }

    function renderBudgetProgress(budget, total) {
        const bar = document.getElementById('progressBar');
        const text = document.getElementById('progressText');
        const input = document.getElementById('budgetInput');

        if (budget <= 0) {
            bar.style.width = '0%';
            text.textContent = 'لم يتم تعيين ميزانية';
            bar.className = 'progress-bar';
            input.value = '';
            return;
        }

        input.value = budget;
        const percentage = Math.min((total / budget) * 100, 100);
        bar.style.width = percentage + '%';
        text.textContent = percentage.toFixed(0) + '%';
        bar.classList.remove('warning', 'caution');
        if (percentage >= 90) bar.classList.add('warning');
        else if (percentage >= 70) bar.classList.add('caution');
    }

    function renderExpenses(expenses) {
        const container = document.getElementById('expensesList');
        const noData = document.getElementById('noExpenses');
        const countEl = document.getElementById('expenseCount');

        if (expenses.length === 0) {
            container.innerHTML = '';
            container.appendChild(noData);
            noData.style.display = 'block';
            countEl.textContent = '';
            return;
        }

        noData.style.display = 'none';
        countEl.textContent = `(${expenses.length} مصروف)`;
        container.innerHTML = expenses.map(exp => {
            const cat = AppLogic.getCategoryMeta(exp.category);
            return `
                <div class="expense-item" data-id="${exp.id}">
                    <div class="expense-category-icon ${cat.cssClass}" style="${categoryStyle(cat)}">
                        <i class="fas ${cat.icon}"></i>
                    </div>
                    <div class="expense-info">
                        <div class="expense-desc">${escapeHTML(exp.description)}</div>
                        <div class="expense-meta">
                            <span class="meta-chip"><i class="fas fa-tag"></i> ${escapeHTML(exp.category)}</span>
                            <span class="meta-chip"><i class="fas fa-calendar"></i> ${formatDate(exp.date)}</span>
                        </div>
                    </div>
                    <div class="expense-amount">${currency(exp.amount)}</div>
                    <div class="expense-actions">
                        <button class="btn-edit" onclick="AppMain.editExpense(${exp.id})" title="تعديل المصروف">
                            <i class="fas fa-pen"></i>
                        </button>
                        <button class="btn-delete" onclick="AppMain.deleteExpense(${exp.id})" title="حذف المصروف">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function renderChart(expenses) {
        if (typeof Chart === 'undefined') return;
        const canvas = document.getElementById('expenseChart');
        const noData = document.getElementById('noChartData');

        if (expenses.length === 0) {
            canvas.style.display = 'none';
            noData.style.display = 'block';
            if (pieChart) {
                pieChart.destroy();
                pieChart = null;
            }
            renderDailyChart([]);
            return;
        }

        canvas.style.display = 'block';
        noData.style.display = 'none';
        const dist = AppLogic.getCategoryDistribution(expenses);

        if (pieChart) {
            pieChart.data.labels = dist.labels;
            pieChart.data.datasets[0].data = dist.data;
            pieChart.data.datasets[0].backgroundColor = dist.colors;
            pieChart.update();
            renderDailyChart(expenses);
            return;
        }

        pieChart = new Chart(canvas.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: dist.labels,
                datasets: [{
                    data: dist.data,
                    backgroundColor: dist.colors,
                    borderColor: 'rgba(10, 14, 26, 0.8)',
                    borderWidth: 3,
                    hoverOffset: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        rtl: true,
                        labels: {
                            font: { family: 'Cairo', size: 13, weight: '600' },
                            color: '#f1f5f9',
                            padding: 16,
                            usePointStyle: true,
                            pointStyleWidth: 10
                        }
                    },
                    tooltip: {
                        rtl: true,
                        titleFont: { family: 'Cairo', weight: '700' },
                        bodyFont: { family: 'Cairo' },
                        callbacks: {
                            label(context) {
                                const val = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const pct = total ? ((val / total) * 100).toFixed(1) : 0;
                                return ` ${currency(val)} (${pct}%)`;
                            }
                        }
                    }
                },
                cutout: '60%'
            }
        });
        renderDailyChart(expenses);
    }

    function renderDailyChart(expenses) {
        const canvas = document.getElementById('dailyChart');
        if (!canvas) return;

        const dailyTotals = AppLogic.getDailyTotals(expenses);
        const labels = dailyTotals.map(([date]) => formatShortDate(date));
        const data = dailyTotals.map(([, total]) => total);

        if (dailyChart) {
            dailyChart.data.labels = labels;
            dailyChart.data.datasets[0].data = data;
            dailyChart.update();
            return;
        }

        dailyChart = new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'المصروف اليومي',
                    data,
                    backgroundColor: 'rgba(6, 182, 212, 0.7)',
                    borderColor: '#06b6d4',
                    borderWidth: 1,
                    borderRadius: 8,
                    maxBarThickness: 34
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        rtl: true,
                        titleFont: { family: 'Cairo', weight: '700' },
                        bodyFont: { family: 'Cairo' },
                        callbacks: {
                            label(context) {
                                return ` ${currency(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: '#94a3b8', font: { family: 'Cairo' } }
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(148, 163, 184, 0.16)' },
                        ticks: { color: '#94a3b8', font: { family: 'Cairo' } }
                    }
                }
            }
        });
    }

    function renderMonthlySummary(summary) {
        const container = document.getElementById('monthlySummary');
        if (!container) return;
        container.innerHTML = `
            <div class="summary-item"><span>عدد المصاريف</span><strong>${summary.count}</strong></div>
            <div class="summary-item"><span>متوسط المصروف</span><strong>${currency(summary.average)}</strong></div>
            <div class="summary-item"><span>أعلى مصروف</span><strong>${summary.highest ? currency(summary.highest.amount) : '—'}</strong></div>
            <div class="summary-item"><span>أكثر يوم صرف</span><strong>${summary.busiestDay === '—' ? '—' : formatDate(summary.busiestDay)}</strong></div>
        `;
    }

    function renderCategoryLimits(categories, limits, categoryTotals) {
        const list = document.getElementById('categoryLimitsList');
        if (!list) return;
        const active = categories.filter(category => Number(limits[category] || 0) > 0);

        if (active.length === 0) {
            list.innerHTML = '<p class="muted-note">لم يتم تعيين حدود للفئات بعد.</p>';
            return;
        }

        list.innerHTML = active.map(category => {
            const meta = AppLogic.getCategoryMeta(category);
            const limit = Number(limits[category]);
            const spent = Number(categoryTotals[category] || 0);
            const percentage = Math.min((spent / limit) * 100, 100);
            const status = percentage >= 90 ? 'danger' : percentage >= 75 ? 'warning' : 'safe';
            const statusLabel = percentage >= 100 ? 'متجاوز' : percentage >= 90 ? 'خطر' : percentage >= 75 ? 'قريب' : 'آمن';
            return `
                <div class="limit-row ${status}">
                    <div class="limit-category">
                        <span class="limit-icon ${meta.cssClass}" style="${categoryStyle(meta)}"><i class="fas ${meta.icon}"></i></span>
                        <div>
                            <strong>${escapeHTML(category)}</strong>
                            <span>${currency(spent)} من ${currency(limit)} - ${percentage.toFixed(0)}% (${statusLabel})</span>
                        </div>
                    </div>
                    <div class="mini-progress"><span style="width:${percentage}%"></span></div>
                    <button type="button" onclick="AppMain.removeCategoryLimit(decodeURIComponent('${encodeURIComponent(category)}'))" title="حذف الحد">
                        <i class="fas fa-xmark"></i>
                    </button>
                </div>
            `;
        }).join('');
    }

    function renderAIAdvice(advice) {
        const el = document.getElementById('aiAdviceText');
        el.textContent = '';
        let i = 0;
        const speed = 10;
        function typeWriter() {
            if (i < advice.length) {
                el.textContent += advice[i];
                i++;
                setTimeout(typeWriter, speed);
            }
        }
        typeWriter();
    }

    function showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            info: 'fa-info-circle',
            warning: 'fa-exclamation-triangle'
        };
        toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${message}`;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3500);
    }

    function clearForm() {
        document.getElementById('expAmount').value = '';
        document.getElementById('expCategory').value = '';
        document.getElementById('expDate').value = '';
        document.getElementById('expDesc').value = '';
    }

    function formatDate(dateStr) {
        if (!dateStr) return '—';
        const [year, month, day] = String(dateStr).split('-').map(Number);
        const d = new Date(year, month - 1, day);
        return d.toLocaleDateString('ar', {
            calendar: 'gregory',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    }

    function formatShortDate(dateStr) {
        if (!dateStr) return '—';
        const [, month, day] = String(dateStr).split('-');
        return `${day}/${month}`;
    }

    function escapeHTML(value) {
        return String(value)
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');
    }

    function escapeAttribute(value) {
        return escapeHTML(value).replaceAll('\\', '\\\\');
    }

    function categoryStyle(meta) {
        if (!meta || !meta.color) return '';
        return `background:${hexToRgba(meta.color, 0.16)}; color:${meta.color};`;
    }

    function hexToRgba(hex, alpha) {
        const clean = String(hex || '').replace('#', '');
        if (clean.length !== 6) return `rgba(6, 182, 212, ${alpha})`;
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    return {
        renderStats,
        renderBudgetProgress,
        renderExpenses,
        renderChart,
        renderMonthlySummary,
        renderCategoryLimits,
        renderAIAdvice,
        showToast,
        clearForm,
        formatDate
    };
})();
