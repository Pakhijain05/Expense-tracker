// Expense Tracker JavaScript

class ExpenseTracker {
    constructor() {
        this.transactions = JSON.parse(localStorage.getItem('expenseTracker')) || [];
        this.budgets = JSON.parse(localStorage.getItem('expenseTrackerBudgets')) || [];
        this.alerts = JSON.parse(localStorage.getItem('expenseTrackerAlerts')) || [];
        this.currentEditId = null;
        this.charts = {};
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setDefaultDate();
        this.setupNavigation();
        this.updateUI();
        this.updateCharts();
        this.updateBudget();
        this.updateAlerts();
    }

    setupEventListeners() {
        // Form submission
        document.getElementById('expenseForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTransaction();
        });

        // Filter changes
        document.getElementById('filterCategory').addEventListener('change', () => this.filterTransactions());
        document.getElementById('filterType').addEventListener('change', () => this.filterTransactions());

        // Modal events
        document.querySelector('.close').addEventListener('click', () => this.closeEditModal());
        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.updateTransaction();
        });

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeEditModal();
            }
        });

        // Click-to-edit summary amounts (Total, Income, Expense)
        const totalEl = document.getElementById('totalBalance');
        const incomeEl = document.getElementById('totalIncome');
        const expenseEl = document.getElementById('totalExpense');

        totalEl.addEventListener('click', () => this.enableInlineAmountEdit(totalEl, 'balance'));
        incomeEl.addEventListener('click', () => this.enableInlineAmountEdit(incomeEl, 'income'));
        expenseEl.addEventListener('click', () => this.enableInlineAmountEdit(expenseEl, 'expense'));

        // Budget form
        document.getElementById('addBudgetBtn').addEventListener('click', () => this.openBudgetModal());
        document.getElementById('budgetForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addBudget();
        });
    }

    setupNavigation() {
        const navTabs = document.querySelectorAll('.nav-tab');
        const tabPanes = document.querySelectorAll('.tab-pane');

        navTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const targetTab = tab.getAttribute('data-tab');
                
                // Update active tab
                navTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                // Update active pane
                tabPanes.forEach(pane => pane.classList.remove('active'));
                document.getElementById(`${targetTab}-tab`).classList.add('active');
                
                // Update charts when charts tab is activated
                if (targetTab === 'charts') {
                    setTimeout(() => this.updateCharts(), 100);
                }
            });
        });
    }

    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('date').value = today;
    }

    addTransaction() {
        const description = document.getElementById('description').value.trim();
        const amount = parseFloat(document.getElementById('amount').value);
        const category = document.getElementById('category').value;
        const date = document.getElementById('date').value;
        const type = document.querySelector('input[name="type"]:checked').value;

        if (!description || !amount || !category || !date) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        const transaction = {
            id: Date.now(),
            description,
            amount,
            category,
            date,
            type,
            createdAt: new Date().toISOString()
        };

        this.transactions.unshift(transaction);
        this.saveToLocalStorage();
        this.updateUI();
        this.updateCharts();
        this.updateBudget();
        this.checkBudgetAlerts();
        this.resetForm();
        this.showNotification('Transaction added successfully!', 'success');
    }

    updateTransaction() {
        const description = document.getElementById('editDescription').value.trim();
        const amount = parseFloat(document.getElementById('editAmount').value);
        const category = document.getElementById('editCategory').value;
        const date = document.getElementById('editDate').value;
        const type = document.querySelector('input[name="editType"]:checked').value;

        if (!description || !amount || !category || !date) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        const index = this.transactions.findIndex(t => t.id === this.currentEditId);
        if (index !== -1) {
            this.transactions[index] = {
                ...this.transactions[index],
                description,
                amount,
                category,
                date,
                type,
                updatedAt: new Date().toISOString()
            };

            this.saveToLocalStorage();
            this.updateUI();
            this.updateCharts();
            this.updateBudget();
            this.checkBudgetAlerts();
            this.closeEditModal();
            this.showNotification('Transaction updated successfully!', 'success');
        }
    }

    deleteTransaction(id) {
        if (confirm('Are you sure you want to delete this transaction?')) {
            this.transactions = this.transactions.filter(t => t.id !== id);
            this.saveToLocalStorage();
            this.updateUI();
            this.updateCharts();
            this.updateBudget();
            this.checkBudgetAlerts();
            this.showNotification('Transaction deleted successfully!', 'success');
        }
    }

    editTransaction(id) {
        const transaction = this.transactions.find(t => t.id === id);
        if (transaction) {
            this.currentEditId = id;
            this.populateEditForm(transaction);
            this.openEditModal();
        }
    }

    populateEditForm(transaction) {
        document.getElementById('editDescription').value = transaction.description;
        document.getElementById('editAmount').value = transaction.amount;
        document.getElementById('editCategory').value = transaction.category;
        document.getElementById('editDate').value = transaction.date;
        
        if (transaction.type === 'expense') {
            document.getElementById('editExpense').checked = true;
        } else {
            document.getElementById('editIncome').checked = true;
        }
    }

    openEditModal() {
        document.getElementById('editModal').style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    closeEditModal() {
        document.getElementById('editModal').style.display = 'none';
        document.body.style.overflow = 'auto';
        this.currentEditId = null;
        document.getElementById('editForm').reset();
    }

    filterTransactions() {
        const categoryFilter = document.getElementById('filterCategory').value;
        const typeFilter = document.getElementById('filterType').value;

        let filteredTransactions = this.transactions;

        if (categoryFilter) {
            filteredTransactions = filteredTransactions.filter(t => t.category === categoryFilter);
        }

        if (typeFilter) {
            filteredTransactions = filteredTransactions.filter(t => t.type === typeFilter);
        }

        this.renderTransactions(filteredTransactions);
    }

    updateUI() {
        this.updateSummary();
        this.filterTransactions();
    }

    updateSummary() {
        const totalIncome = this.transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);

        const totalExpense = this.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        const totalBalance = totalIncome - totalExpense;

        document.getElementById('totalBalance').textContent = this.formatCurrency(totalBalance);
        document.getElementById('totalIncome').textContent = this.formatCurrency(totalIncome);
        document.getElementById('totalExpense').textContent = this.formatCurrency(totalExpense);
    }

    // Enable inline editing for summary numbers and add balancing adjustment transaction
    enableInlineAmountEdit(element, kind) {
        if (element.querySelector('input')) return; // Already editing

        const currentText = element.textContent;
        const currentValue = this.parseCurrencyText(currentText);

        const input = document.createElement('input');
        input.type = 'number';
        input.step = '0.01';
        input.min = '0';
        input.value = currentValue.toFixed(2);
        input.style.width = '120px';
        input.style.font = 'inherit';
        input.style.textAlign = 'right';
        input.style.padding = '2px 6px';
        input.style.borderRadius = '4px';

        const commit = () => {
            const raw = parseFloat(input.value);
            if (isNaN(raw) || raw < 0) {
                element.textContent = currentText;
                return;
            }

            // Compute current totals
            const totals = this.getTotals();

            if (kind === 'income') {
                const diff = raw - totals.totalIncome;
                if (Math.abs(diff) > 0) {
                    this.addAdjustmentTransaction('Income Adjustment', Math.abs(diff), diff >= 0 ? 'income' : 'expense', 'income');
                }
            } else if (kind === 'expense') {
                const diff = raw - totals.totalExpense;
                if (Math.abs(diff) > 0) {
                    this.addAdjustmentTransaction('Expense Adjustment', Math.abs(diff), diff >= 0 ? 'expense' : 'income', 'expense');
                }
            } else {
                // balance
                const diff = raw - (totals.totalIncome - totals.totalExpense);
                if (Math.abs(diff) > 0) {
                    const type = diff >= 0 ? 'income' : 'expense';
                    this.addAdjustmentTransaction('Balance Adjustment', Math.abs(diff), type, 'other');
                }
            }

            // UI will refresh via addAdjustmentTransaction
        };

        element.textContent = '';
        element.appendChild(input);
        input.focus();
        input.select();

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                commit();
            } else if (e.key === 'Escape') {
                element.textContent = currentText;
            }
        });
        input.addEventListener('blur', commit);
    }

    getTotals() {
        const totalIncome = this.transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        const totalExpense = this.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
        return { totalIncome, totalExpense };
    }

    addAdjustmentTransaction(description, amount, type, category = 'other') {
        const transaction = {
            id: Date.now(),
            description,
            amount,
            category,
            date: new Date().toISOString().split('T')[0],
            type,
            createdAt: new Date().toISOString()
        };
        this.transactions.unshift(transaction);
        this.saveToLocalStorage();
        this.updateUI();
        this.showNotification(`${description} added`, 'success');
    }

    parseCurrencyText(text) {
        const cleaned = String(text).replace(/[^0-9.\-]/g, '');
        const value = parseFloat(cleaned);
        return isNaN(value) ? 0 : value;
    }

    renderTransactions(transactions) {
        const container = document.getElementById('transactionsList');
        
        if (transactions.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-receipt"></i>
                    <h3>No transactions found</h3>
                    <p>Add your first transaction to get started!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = transactions.map(transaction => `
            <div class="transaction-item" data-id="${transaction.id}">
                <div class="transaction-info">
                    <div class="transaction-description">${transaction.description}</div>
                    <div class="transaction-details">
                        ${this.getCategoryIcon(transaction.category)} ${this.formatCategory(transaction.category)} • 
                        ${this.formatDate(transaction.date)}
                    </div>
                </div>
                <div class="transaction-amount ${transaction.type}">
                    ${transaction.type === 'expense' ? '-' : '+'}${this.formatCurrency(transaction.amount)}
                </div>
                <div class="transaction-actions">
                    <button class="btn-edit" onclick="expenseTracker.editTransaction(${transaction.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-delete" onclick="expenseTracker.deleteTransaction(${transaction.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    getCategoryIcon(category) {
        const icons = {
            food: 'fas fa-utensils',
            transport: 'fas fa-car',
            entertainment: 'fas fa-film',
            shopping: 'fas fa-shopping-bag',
            health: 'fas fa-heartbeat',
            education: 'fas fa-graduation-cap',
            utilities: 'fas fa-bolt',
            income: 'fas fa-rupee-sign',
            other: 'fas fa-ellipsis-h'
        };
        return `<i class="${icons[category] || icons.other}"></i>`;
    }

    formatCategory(category) {
        const categories = {
            food: 'Food & Dining',
            transport: 'Transportation',
            entertainment: 'Entertainment',
            shopping: 'Shopping',
            health: 'Healthcare',
            education: 'Education',
            utilities: 'Utilities',
            income: 'Income',
            other: 'Other'
        };
        return categories[category] || category;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (date.toDateString() === today.toDateString()) {
            return 'Today';
        } else if (date.toDateString() === yesterday.toDateString()) {
            return 'Yesterday';
        } else {
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
        }
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount);
    }

    resetForm() {
        document.getElementById('expenseForm').reset();
        this.setDefaultDate();
        document.getElementById('expense').checked = true;
    }

    saveToLocalStorage() {
        localStorage.setItem('expenseTracker', JSON.stringify(this.transactions));
        localStorage.setItem('expenseTrackerBudgets', JSON.stringify(this.budgets));
        localStorage.setItem('expenseTrackerAlerts', JSON.stringify(this.alerts));
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas ${this.getNotificationIcon(type)}"></i>
                <span>${message}</span>
            </div>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
            z-index: 10000;
            transform: translateX(100%);
            transition: transform 0.3s ease;
            max-width: 300px;
        `;

        // Add to page
        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    getNotificationIcon(type) {
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            info: 'fa-info-circle'
        };
        return icons[type] || icons.info;
    }

    // Chart Methods
    updateCharts() {
        this.updateCategoryChart();
        this.updateTrendChart();
        this.updateIncomeExpenseChart();
    }

    updateCategoryChart() {
        const ctx = document.getElementById('categoryChart');
        if (!ctx) return;

        const categoryData = this.getCategoryData();
        const labels = Object.keys(categoryData);
        const data = Object.values(categoryData);

        if (this.charts.categoryChart) {
            this.charts.categoryChart.destroy();
        }

        this.charts.categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: [
                        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
                        '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    updateTrendChart() {
        const ctx = document.getElementById('trendChart');
        if (!ctx) return;

        const trendData = this.getTrendData();
        const labels = trendData.labels;
        const incomeData = trendData.income;
        const expenseData = trendData.expenses;

        if (this.charts.trendChart) {
            this.charts.trendChart.destroy();
        }

        this.charts.trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Income',
                    data: incomeData,
                    borderColor: '#27ae60',
                    backgroundColor: 'rgba(39, 174, 96, 0.1)',
                    tension: 0.4
                }, {
                    label: 'Expenses',
                    data: expenseData,
                    borderColor: '#e74c3c',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    updateIncomeExpenseChart() {
        const ctx = document.getElementById('incomeExpenseChart');
        if (!ctx) return;

        const totals = this.getTotals();
        const data = [totals.totalIncome, totals.totalExpense];

        if (this.charts.incomeExpenseChart) {
            this.charts.incomeExpenseChart.destroy();
        }

        this.charts.incomeExpenseChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Income', 'Expenses'],
                datasets: [{
                    data: data,
                    backgroundColor: ['#27ae60', '#e74c3c']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    getCategoryData() {
        const categoryTotals = {};
        this.transactions
            .filter(t => t.type === 'expense')
            .forEach(transaction => {
                const category = this.formatCategory(transaction.category);
                categoryTotals[category] = (categoryTotals[category] || 0) + transaction.amount;
            });
        return categoryTotals;
    }

    getTrendData() {
        const last6Months = [];
        const now = new Date();
        
        for (let i = 5; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            last6Months.push(date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }));
        }

        const incomeData = [];
        const expenseData = [];

        last6Months.forEach(month => {
            const monthDate = new Date(month);
            const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
            const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);

            const monthIncome = this.transactions
                .filter(t => t.type === 'income' && new Date(t.date) >= monthStart && new Date(t.date) <= monthEnd)
                .reduce((sum, t) => sum + t.amount, 0);

            const monthExpense = this.transactions
                .filter(t => t.type === 'expense' && new Date(t.date) >= monthStart && new Date(t.date) <= monthEnd)
                .reduce((sum, t) => sum + t.amount, 0);

            incomeData.push(monthIncome);
            expenseData.push(monthExpense);
        });

        return {
            labels: last6Months,
            income: incomeData,
            expenses: expenseData
        };
    }

    // Budget Methods
    openBudgetModal() {
        document.getElementById('budgetModal').style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    closeBudgetModal() {
        document.getElementById('budgetModal').style.display = 'none';
        document.body.style.overflow = 'auto';
        document.getElementById('budgetForm').reset();
    }

    addBudget() {
        const category = document.getElementById('budgetCategory').value;
        const amount = parseFloat(document.getElementById('budgetAmount').value);
        const period = document.getElementById('budgetPeriod').value;

        if (!category || !amount) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        // Check if budget already exists for this category
        const existingBudget = this.budgets.find(b => b.category === category && b.period === period);
        if (existingBudget) {
            existingBudget.amount = amount;
            existingBudget.updatedAt = new Date().toISOString();
        } else {
            const budget = {
                id: Date.now(),
                category,
                amount,
                period,
                createdAt: new Date().toISOString()
            };
            this.budgets.push(budget);
        }

        this.saveToLocalStorage();
        this.updateBudget();
        this.closeBudgetModal();
        this.showNotification('Budget added successfully!', 'success');
    }

    updateBudget() {
        const container = document.getElementById('budgetList');
        if (!container) return;

        if (this.budgets.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-piggy-bank"></i>
                    <h3>No budgets set</h3>
                    <p>Add your first budget to start tracking your spending limits!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.budgets.map(budget => {
            const spent = this.getCategorySpent(budget.category, budget.period);
            const percentage = (spent / budget.amount) * 100;
            const status = percentage >= 100 ? 'danger' : percentage >= 80 ? 'warning' : '';

            return `
                <div class="budget-item">
                    <div class="budget-info">
                        <h4>${this.formatCategory(budget.category)}</h4>
                        <small>${budget.period} • Spent: ${this.formatCurrency(spent)} / ${this.formatCurrency(budget.amount)}</small>
                    </div>
                    <div class="budget-progress">
                        <div class="progress-bar">
                            <div class="progress-fill ${status}" style="width: ${Math.min(percentage, 100)}%"></div>
                        </div>
                    </div>
                    <div class="budget-amount">
                        ${percentage.toFixed(1)}%
                    </div>
                </div>
            `;
        }).join('');
    }

    getCategorySpent(category, period) {
        const now = new Date();
        let startDate, endDate;

        switch (period) {
            case 'weekly':
                startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                endDate = now;
                break;
            case 'monthly':
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                break;
            case 'yearly':
                startDate = new Date(now.getFullYear(), 0, 1);
                endDate = new Date(now.getFullYear(), 11, 31);
                break;
        }

        return this.transactions
            .filter(t => t.type === 'expense' && 
                        t.category === category && 
                        new Date(t.date) >= startDate && 
                        new Date(t.date) <= endDate)
            .reduce((sum, t) => sum + t.amount, 0);
    }

    // Alert Methods
    checkBudgetAlerts() {
        this.alerts = []; // Clear existing alerts

        this.budgets.forEach(budget => {
            const spent = this.getCategorySpent(budget.category, budget.period);
            const percentage = (spent / budget.amount) * 100;

            if (percentage >= 100) {
                this.addAlert('danger', 'Budget Exceeded', 
                    `You've exceeded your ${budget.period} budget for ${this.formatCategory(budget.category)} by ${this.formatCurrency(spent - budget.amount)}`);
            } else if (percentage >= 90) {
                this.addAlert('warning', 'Budget Warning', 
                    `You're at ${percentage.toFixed(1)}% of your ${budget.period} budget for ${this.formatCategory(budget.category)}`);
            }
        });

        // Check for unusual spending patterns
        this.checkSpendingPatterns();
        this.updateAlerts();
    }

    checkSpendingPatterns() {
        const today = new Date();
        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
        
        const todayExpenses = this.transactions
            .filter(t => t.type === 'expense' && new Date(t.date).toDateString() === today.toDateString())
            .reduce((sum, t) => sum + t.amount, 0);

        const yesterdayExpenses = this.transactions
            .filter(t => t.type === 'expense' && new Date(t.date).toDateString() === yesterday.toDateString())
            .reduce((sum, t) => sum + t.amount, 0);

        if (todayExpenses > yesterdayExpenses * 2 && todayExpenses > 1000) {
            this.addAlert('warning', 'High Spending Alert', 
                `You spent ${this.formatCurrency(todayExpenses)} today, which is significantly higher than yesterday's ${this.formatCurrency(yesterdayExpenses)}`);
        }
    }

    addAlert(type, title, message) {
        const alert = {
            id: Date.now(),
            type,
            title,
            message,
            timestamp: new Date().toISOString(),
            read: false
        };
        this.alerts.unshift(alert);
    }

    updateAlerts() {
        const container = document.getElementById('alertsList');
        if (!container) return;

        if (this.alerts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-bell-slash"></i>
                    <h3>No alerts</h3>
                    <p>You're all caught up! No budget warnings or spending alerts.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.alerts.map(alert => `
            <div class="alert-item ${alert.type}">
                <div class="alert-header">
                    <h4 class="alert-title">${alert.title}</h4>
                    <span class="alert-time">${this.formatDate(alert.timestamp)}</span>
                </div>
                <p class="alert-message">${alert.message}</p>
            </div>
        `).join('');
    }
}

// Global functions for modal close (used in HTML onclick)
function closeEditModal() {
    expenseTracker.closeEditModal();
}

function closeBudgetModal() {
    expenseTracker.closeBudgetModal();
}

// Initialize the app using dedicated login page
let expenseTracker;

document.addEventListener('DOMContentLoaded', () => {
    // auth.js is loaded in index.html head
    if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
        window.location.replace('login.html');
        return;
    }
    expenseTracker = new ExpenseTracker();
});

// Add some sample data for demonstration (optional)
function addSampleData() {
    const sampleTransactions = [
        {
            id: Date.now() - 1000,
            description: 'Salary',
            amount: 5000,
            category: 'income',
            date: new Date().toISOString().split('T')[0],
            type: 'income',
            createdAt: new Date().toISOString()
        },
        {
            id: Date.now() - 2000,
            description: 'Grocery Shopping',
            amount: 120.50,
            category: 'food',
            date: new Date().toISOString().split('T')[0],
            type: 'expense',
            createdAt: new Date().toISOString()
        },
        {
            id: Date.now() - 3000,
            description: 'Gas Station',
            amount: 45.00,
            category: 'transport',
            date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
            type: 'expense',
            createdAt: new Date().toISOString()
        }
    ];

    if (expenseTracker.transactions.length === 0) {
        expenseTracker.transactions = sampleTransactions;
        expenseTracker.saveToLocalStorage();
        expenseTracker.updateUI();
    }
}

// Uncomment the line below to add sample data for demonstration
// addSampleData();
