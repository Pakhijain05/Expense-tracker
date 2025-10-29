// Simple client-side auth utilities
// Stores a user object in localStorage under the key 'expenseTrackerUser'

function getAuthUser() {
    try {
        return JSON.parse(localStorage.getItem('expenseTrackerUser')) || null;
    } catch (_) {
        return null;
    }
}

function setAuthUser(user) {
    localStorage.setItem('expenseTrackerUser', JSON.stringify(user));
}

function clearAuthUser() {
    localStorage.removeItem('expenseTrackerUser');
}

function isAuthenticated() {
    return !!getAuthUser();
}

function requireAuth() {
    if (!isAuthenticated()) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

function goToApp() {
    window.location.href = 'index.html';
}


