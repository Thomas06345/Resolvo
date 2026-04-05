// --- DOM & AUTH ---
const user = JSON.parse(localStorage.getItem('user'));
const token = localStorage.getItem('token');
const API_URL = window.API_BASE;

// Page context
const currentPath = window.location.pathname;
const currentPage = currentPath.split('/').pop() || 'index.html';

// Auth protection: Redirect to login if not authenticated
const isAuthPage = currentPage === 'index.html' || currentPage === 'signup.html' || currentPage === '';
if (!token && !isAuthPage) {
    window.location.href = 'index.html';
}

// Role-based protection
if (user && token) {
    const role = (user.role || '').toLowerCase();
    let targetPage = '';
    
    if (role === 'student') targetPage = 'student-dashboard.html';
    else if (role === 'faculty' || role === 'faculty advisor') targetPage = 'faculty-dashboard.html';
    else if (role === 'hod') targetPage = 'hod-dashboard.html';
    else if (role === 'admin') targetPage = 'admin-dashboard.html';

    const dashboardPages = ['student-dashboard.html', 'faculty-dashboard.html', 'hod-dashboard.html', 'admin-dashboard.html', 'dashboard.html'];
    
    // Only redirect if we are on a generic dashboard page and it's not the right one
    if (targetPage && (currentPage === 'dashboard.html' || (dashboardPages.includes(currentPage) && currentPage !== targetPage))) {
        // Prevent infinite loops by checking if we're already there
        if (currentPage !== targetPage) {
            window.location.href = targetPage;
        }
    }
}

function redirectByRole(role) {
    const r = (role || '').toLowerCase();
    if (r === 'student') window.location.href = 'student-dashboard.html';
    else if (r === 'faculty' || r === 'faculty advisor') window.location.href = 'faculty-dashboard.html';
    else if (r === 'hod') window.location.href = 'hod-dashboard.html';
    else if (r === 'admin') window.location.href = 'admin-dashboard.html';
}

// --- UI INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initSidebar();
    populateUserInfo();
    
    // Page specific loads
    if (document.getElementById('issues-list')) {
        loadIssues();
    }

    // Event Listeners
    const issueForm = document.getElementById('issue-form');
    if (issueForm) {
        issueForm.addEventListener('submit', handleIssueSubmit);
        
        // Add file selection listener for preview/visual feedback
        const fileInput = document.getElementById('issue-proof');
        if (fileInput) {
            fileInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    console.log(`File selected: ${file.name}`);
                    // Could add a small preview here if desired
                }
            });
        }
    }
    
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.clear();
            window.location.href = 'index.html';
        });
    }
});

// --- THEME & SIDEBAR ---
const initTheme = () => {
    const body = document.body;
    const toggle = document.getElementById('dark-mode-toggle');
    const savedTheme = localStorage.getItem('theme') || 'light';
    
    // Apply saved theme immediately
    if (savedTheme === 'dark') {
        body.classList.add('dark-mode');
        if (toggle) toggle.innerHTML = '<i class="fas fa-sun"></i>';
    } else {
        body.classList.remove('dark-mode');
        if (toggle) toggle.innerHTML = '<i class="fas fa-moon"></i>';
    }

    if (toggle) {
        toggle.addEventListener('click', () => {
            const isDark = body.classList.toggle('dark-mode');
            const newTheme = isDark ? 'dark' : 'light';
            localStorage.setItem('theme', newTheme);
            toggle.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
            console.log(`Theme changed to: ${newTheme}`);
        });
    }
};

const initSidebar = () => {
    const toggle = document.querySelector('.sidebar-toggle');
    const sidebar = document.querySelector('.sidebar');
    const sidebarMenu = document.querySelector('.sidebar-menu');

    // Do NOT overwrite sidebar for admin-dashboard.html as it uses a specialized SPA sidebar
    if (currentPage === 'admin-dashboard.html') return;

    if (toggle && sidebar) {
        toggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
        
        // Close sidebar when clicking outside on mobile
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 1024 && 
                !sidebar.contains(e.target) && 
                !toggle.contains(e.target) && 
                sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
            }
        });
    }

    // Dynamic Sidebar Items based on Role
    if (sidebarMenu && user) {
        const role = (user.role || '').toLowerCase();
        let menuHtml = '';

        if (role === 'student') {
            menuHtml = `
                <a href="student-dashboard.html" class="menu-item ${currentPage === 'student-dashboard.html' ? 'active' : ''}">
                    <i class="fas fa-th-large"></i><span>Dashboard</span>
                </a>
                <a href="submit-issue.html" class="menu-item ${currentPage === 'submit-issue.html' ? 'active' : ''}">
                    <i class="fas fa-plus-circle"></i><span>Submit Issue</span>
                </a>
                <a href="my-issues.html" class="menu-item ${currentPage === 'my-issues.html' ? 'active' : ''}">
                    <i class="fas fa-list-check"></i><span>My Issues</span>
                </a>
            `;
        } else if (role === 'faculty' || role === 'faculty advisor') {
            menuHtml = `
                <a href="faculty-dashboard.html" class="menu-item ${currentPage === 'faculty-dashboard.html' ? 'active' : ''}">
                    <i class="fas fa-th-large"></i><span>Dashboard</span>
                </a>
                <a href="assigned-issues.html" class="menu-item ${currentPage === 'assigned-issues.html' ? 'active' : ''}">
                    <i class="fas fa-tasks"></i><span>Assigned Issues</span>
                </a>
            `;
        } else if (role === 'hod') {
            menuHtml = `
                <a href="hod-dashboard.html" class="menu-item ${currentPage === 'hod-dashboard.html' ? 'active' : ''}">
                    <i class="fas fa-th-large"></i><span>Dashboard</span>
                </a>
                <a href="department-issues.html" class="menu-item ${currentPage === 'department-issues.html' ? 'active' : ''}">
                    <i class="fas fa-building"></i><span>Department Issues</span>
                </a>
            `;
        } else if (role === 'admin') {
            menuHtml = `
                <a href="admin-dashboard.html" class="menu-item ${currentPage === 'admin-dashboard.html' ? 'active' : ''}">
                    <i class="fas fa-shield-alt"></i><span>Admin Panel</span>
                </a>
            `;
        }

        menuHtml += `
            <a href="profile.html" class="menu-item ${currentPage === 'profile.html' ? 'active' : ''}">
                <i class="fas fa-user-circle"></i><span>Profile</span>
            </a>
        `;
        sidebarMenu.innerHTML = menuHtml;
    }

    // Handle generic dashboard.html links redirecting to role-specific dashboard
    const dashboardLinks = document.querySelectorAll('a[href="dashboard.html"]');
    dashboardLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            if (user) redirectByRole(user.role);
        });
    });
};

const populateUserInfo = () => {
    if (!user || currentPage === 'admin-dashboard.html') return;
    
    // Selectors
    const nameDisplay = document.getElementById('user-name-display');
    const roleDisplay = document.getElementById('user-role-display');
    const initialsDisplay = document.getElementById('user-avatar-initials');
    const welcomeMsg = document.getElementById('welcome-msg');
    const roleTitle = document.getElementById('role-title');

    // Initials calculation
    const initials = user.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'U';

    // Populate
    if (nameDisplay) nameDisplay.textContent = user.name;
    if (roleDisplay) {
        const ur = (user.role || '').toLowerCase();
        if (ur === 'hod') roleDisplay.textContent = 'Head of Department';
        else if (ur === 'faculty' || ur === 'faculty advisor') roleDisplay.textContent = 'Faculty Advisor';
        else roleDisplay.textContent = user.role;
    }
    if (initialsDisplay) initialsDisplay.textContent = initials;
    if (welcomeMsg) welcomeMsg.textContent = `Welcome back, ${user.name.split(' ')[0]}!`;
    
    // Dynamic Role Title handling for generic pages
    if (roleTitle && !currentPath.includes('dashboard')) {
        const ur = (user.role || '').toLowerCase();
        if (ur === 'hod') roleTitle.textContent = 'HoD Dashboard';
        else if (ur === 'faculty' || ur === 'faculty advisor') roleTitle.textContent = 'Faculty Dashboard';
        else roleTitle.textContent = `${user.role} Dashboard`;
    }
};

// --- API FUNCTIONS ---
function getHistoryActorId(actor) {
    if (!actor) return '';
    if (typeof actor === 'string') return actor;
    return String(actor._id || actor.id || '');
}

/** True if the most recent forward/escalate entry in history was performed by this user (they must not use In Progress on that issue). */
function userWasLastForwarderOfIssue(issue, userId) {
    if (!userId || !issue.history || !Array.isArray(issue.history) || issue.history.length === 0) {
        return false;
    }
    for (let i = issue.history.length - 1; i >= 0; i--) {
        const h = issue.history[i];
        const act = (h.action || '').toLowerCase();
        if (act.includes('forward') || act.includes('escalat')) {
            return getHistoryActorId(h.actor) === userId;
        }
    }
    return false;
}

/** Level 1 → Faculty; Level 2 → HoD; Level 3 → Admin only. */
function canMarkInProgressAtLevel(role, escalationLevel) {
    const esc = escalationLevel || 1;
    const r = (role || '').toLowerCase();
    if (r === 'faculty' || r === 'faculty advisor') return esc === 1;
    if (r === 'hod') return esc === 2;
    if (r === 'admin') return esc === 3;
    return false;
}

function canShowInProgressForIssue(issue, role, userId) {
    if (!issue || issue.status === 'Resolved' || issue.status === 'In Progress') return false;
    const esc = issue.escalationLevel || 1;
    if (!canMarkInProgressAtLevel(role, esc)) return false;
    if (userWasLastForwarderOfIssue(issue, userId)) return false;
    return true;
}

window.userWasLastForwarderOfIssue = userWasLastForwarderOfIssue;
window.canShowInProgressForIssue = canShowInProgressForIssue;

window.voteIssue = async (id) => {
    try {
        const res = await fetch(`${API_URL}/issues/vote/${id}`, {
            method: 'POST',
            headers: { 'x-auth-token': token }
        });
        if (res.ok) {
            showNotification('Vote recorded!');
            if (typeof loadIssues === 'function') loadIssues();
        } else {
            const data = await res.json();
            showNotification(data.msg || 'Voting failed', 'error');
        }
    } catch (err) {
        console.error(err);
        showNotification('Server error', 'error');
    }
};

const loadIssues = async () => {
    const list = document.getElementById('issues-list');
    if (!list) return;

    try {
        const role = (user.role || '').toLowerCase();
        let endpoint = `${API_URL}/issues`;
        if (role === 'student') endpoint = `${API_URL}/issues/student`;
        else if (role === 'faculty' || role === 'faculty advisor') endpoint = `${API_URL}/issues/faculty`;
        else if (role === 'hod') endpoint = `${API_URL}/issues/hod`;
        else if (role === 'admin') endpoint = `${API_URL}/issues/admin`;

        const res = await fetch(endpoint, { headers: { 'x-auth-token': token } });
        const data = await res.json();
        
        let displayIssues = [];
        
        if (role === 'student') {
            const myIssues = data.myIssues || [];
            const publicIssues = data.publicIssues || [];
            // On dashboard, show latest 3 personal issues
            displayIssues = myIssues.slice(0, 3);
            updateStats(myIssues);
        } else {
            const list = Array.isArray(data) ? data : (data.issues || []);
            displayIssues = list.slice(0, 5);
            updateStats(list);
        }

        list.innerHTML = '';
        if (displayIssues.length === 0) {
            list.innerHTML = `<div class="empty-state"><i class="fas fa-inbox"></i><p>No recent issues found.</p></div>`;
            return;
        }

        displayIssues.forEach(issue => {
            const statusClass = issue.status.toLowerCase().replace(' ', '-');
            const row = document.createElement('div');
            row.className = 'issue-row';
            
            let actionButtons = '';
            const esc = issue.escalationLevel || 1;
            const currentUserId = user && String(user.id || user._id || '');

            if (role !== 'student' && issue.status !== 'Resolved') {
                let canResolve = false;
                let canForward = false;
                if (role === 'faculty' || role === 'faculty advisor') {
                    canResolve = esc === 1;
                    canForward = esc === 1;
                } else if (role === 'hod') {
                    canResolve = esc === 2;
                    canForward = esc === 2;
                } else if (role === 'admin') {
                    canResolve = true;
                }

                const parts = [];
                if (canResolve) {
                    parts.push(`<button class="btn btn-primary" onclick="updateIssueStatus('${issue._id}', 'Resolved')" style="padding: 0.4rem 0.8rem; font-size: 0.75rem; background: var(--color-success); border:none;">
                            <i class="fas fa-check"></i> Resolve
                        </button>`);
                }
                if (canForward) {
                    parts.push(`<button class="btn btn-primary" onclick="escalateIssue('${issue._id}')" style="padding: 0.4rem 0.8rem; font-size: 0.75rem; background: var(--color-warning); border:none;">
                            <i class="fas fa-arrow-up"></i> Forward
                        </button>`);
                }
                if (parts.length) actionButtons = `<div style="display: flex; gap: 0.5rem;">${parts.join('')}</div>`;
            } else if (role === 'student' && issue.createdBy === currentUserId) {
                actionButtons = `<button class="btn btn-danger" onclick="deleteIssue('${issue._id}')" style="padding: 0.4rem 0.8rem; font-size: 0.75rem; background: #fee2e2; color: #ef4444; border: none;"><i class="fas fa-trash-alt"></i></button>`;
            }

            let reporterInfo = '';
            if (role !== 'student') {
                const dept = issue.createdBy ? issue.createdBy.department : 'N/A';
                const section = issue.createdBy ? issue.createdBy.section : 'N/A';
                reporterInfo = `<span><i class="fas fa-user-graduate"></i> ${dept} - ${section}</span>`;
            }

            row.innerHTML = `
                <div class="issue-icon"><i class="fas fa-file-alt"></i></div>
                <div class="issue-content">
                    <h4>${issue.title}</h4>
                    <div class="issue-meta">
                        <span><i class="fas fa-tag"></i> ${issue.category}</span>
                        ${reporterInfo}
                    </div>
                </div>
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <span class="badge badge-${statusClass}">${issue.status}</span>
                    ${actionButtons}
                </div>
                <div class="issue-time">${new Date(issue.createdAt).toLocaleDateString()}</div>
            `;
            list.appendChild(row);
        });
    } catch (err) {
        console.error('Failed to load issues:', err);
    }
};

const updateStats = (issues = []) => {
    const stats = {
        total: issues.length,
        pending: issues.filter(i => i.status === 'Pending').length,
        inProgress: issues.filter(i => i.status === 'In Progress').length,
        resolved: issues.filter(i => i.status === 'Resolved').length,
        forwarded: issues.filter(i => (i.escalationLevel || 1) >= 2 || i.status === 'Forwarded' || i.status === 'Escalated').length,
        forwardedToMe: issues.filter(i => i.escalationLevel >= 2).length // Specifically for HoD
    };

    if (document.getElementById('stat-total')) document.getElementById('stat-total').innerText = stats.total;
    if (document.getElementById('stat-pending')) document.getElementById('stat-pending').innerText = stats.pending;
    if (document.getElementById('stat-in-progress')) document.getElementById('stat-in-progress').innerText = stats.inProgress;
    if (document.getElementById('stat-resolved')) document.getElementById('stat-resolved').innerText = stats.resolved;
    if (document.getElementById('stat-forwarded')) document.getElementById('stat-forwarded').innerText = stats.forwarded;
    
    // For Admin
    if (document.getElementById('stat-total-issues')) document.getElementById('stat-total-issues').innerText = stats.total;
    if (document.getElementById('stat-system-pending')) document.getElementById('stat-system-pending').innerText = stats.pending;
    if (document.getElementById('stat-system-resolved')) document.getElementById('stat-system-resolved').innerText = stats.resolved;
    
    // For HoD & Faculty Specific Stats
    if (document.getElementById('stat-dept-total')) document.getElementById('stat-dept-total').innerText = stats.total;
    if (document.getElementById('stat-dept-pending')) document.getElementById('stat-dept-pending').innerText = stats.pending;
    if (document.getElementById('stat-dept-progress')) document.getElementById('stat-dept-progress').innerText = stats.inProgress;
    if (document.getElementById('stat-forwarded-to-me')) document.getElementById('stat-forwarded-to-me').innerText = stats.forwardedToMe;
    if (document.getElementById('stat-dept-resolved')) document.getElementById('stat-dept-resolved').innerText = stats.resolved;
};

window.updateStats = updateStats;

const handleIssueSubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

    const title = document.getElementById('issue-title').value;
    const category = document.getElementById('issue-category').value;
    const description = document.getElementById('issue-desc').value;
    const proofFile = document.getElementById('issue-proof') ? document.getElementById('issue-proof').files[0] : null;
    const visibility = document.querySelector('input[name="visibility"]:checked') ? document.querySelector('input[name="visibility"]:checked').value : 'public';

    try {
        // Prepare data. If there is a file, use FormData.
        // Otherwise use JSON (backward compatibility)
        let body;
        let headers = { 'x-auth-token': token };

        if (proofFile) {
            body = new FormData();
            body.append('title', title);
            body.append('category', category);
            body.append('description', description);
            body.append('visibility', visibility);
            body.append('proof', proofFile);
            // No 'Content-Type' header here, fetch will set it for FormData
        } else {
            body = JSON.stringify({ title, description, category, visibility });
            headers['Content-Type'] = 'application/json';
        }

        const res = await fetch(`${API_URL}/issues`, {
            method: 'POST',
            headers,
            body
        });
        
        if (res.ok) {
            window.location.href = 'dashboard.html';
        } else {
            const data = await res.json();
            alert(data.msg || 'Failed to submit issue');
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    } catch (err) {
        console.error('Submission error:', err);
        alert('A network error occurred. Please try again.');
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
};

// --- GLOBAL ACTIONS ---
const showNotification = (message, type = 'success') => {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => notification.classList.add('show'), 10);
    
    // Remove after 3s
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
};

window.updateIssueStatus = async (id, status) => {
    try {
        const res = await fetch(`${API_URL}/issues/status/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'x-auth-token': token
            },
            body: JSON.stringify({ status })
        });
        if (res.ok) {
            showNotification(status === 'In Progress' ? 'Issue marked as in progress' : `Issue marked as ${status}`);
            // Find and call the appropriate loading function for the current page
            if (typeof loadIssues === 'function' && document.getElementById('issues-list')) {
                loadIssues();
            } else if (typeof loadDashboardData === 'function') {
                loadDashboardData();
            } else if (typeof window.loadFacultyIssues === 'function' && document.getElementById('assigned-issues-table')) {
                window.loadFacultyIssues();
            } else if (typeof window.loadHodIssues === 'function' && document.getElementById('dept-issues-table')) {
                window.loadHodIssues();
            } else if (typeof window.loadStudentIssues === 'function' && document.getElementById('my-issues-list')) {
                window.loadStudentIssues();
            } else {
                console.log('Update successful, refreshing dashboard data');
                const currentDashboard = document.querySelector('body').className;
                if (currentDashboard.includes('role-faculty')) {
                    if (window.loadFacultyIssues) window.loadFacultyIssues();
                } else if (currentDashboard.includes('role-hod')) {
                    if (window.loadHodIssues) window.loadHodIssues();
                } else if (currentDashboard.includes('role-admin')) {
                    if (window.loadAdminIssues) window.loadAdminIssues();
                } else {
                    console.log('Update successful');
                }
            }
        } else {
            const data = await res.json();
            showNotification(data.msg || 'Update failed', 'error');
        }
    } catch (err) {
        console.error(err);
        showNotification('Server error', 'error');
    }
};

window.escalateIssue = async (id) => {
    try {
        const res = await fetch(`${API_URL}/issues/escalate/${id}`, {
            method: 'PUT',
            headers: { 'x-auth-token': token }
        });
        if (res.ok) {
            showNotification('Issue forwarded successfully!');
            // Find and call the appropriate loading function for the current page
            if (typeof loadIssues === 'function' && document.getElementById('issues-list')) {
                loadIssues();
            } else if (typeof loadDashboardData === 'function') {
                loadDashboardData();
            } else if (typeof window.loadFacultyIssues === 'function' && document.getElementById('assigned-issues-table')) {
                window.loadFacultyIssues();
            } else if (typeof window.loadHodIssues === 'function' && document.getElementById('dept-issues-table')) {
                window.loadHodIssues();
            } else if (typeof window.loadStudentIssues === 'function' && document.getElementById('my-issues-list')) {
                window.loadStudentIssues();
            } else {
                const currentDashboard = document.querySelector('body').className;
                if (currentDashboard.includes('role-faculty')) {
                    if (window.loadFacultyIssues) window.loadFacultyIssues();
                } else if (currentDashboard.includes('role-hod')) {
                    if (window.loadHodIssues) window.loadHodIssues();
                } else if (currentDashboard.includes('role-admin')) {
                    if (window.loadAdminIssues) window.loadAdminIssues();
                } else {
                    console.log('Forwarded successful');
                }
            }
        } else {
            const data = await res.json();
            showNotification(data.msg || 'Escalation failed', 'error');
        }
    } catch (err) {
        console.error(err);
        showNotification('Server error', 'error');
    }
};

window.deleteIssue = async (id) => {
    showConfirmModal(
        'Delete Issue?', 
        'Are you sure you want to delete this issue? This action cannot be undone and the issue will be permanently removed from the system.',
        async () => {
            try {
                const res = await fetch(`${API_URL}/issues/${id}`, {
                    method: 'DELETE',
                    headers: { 'x-auth-token': token }
                });
                if (res.ok) {
                    showNotification('Issue deleted successfully!');
                    // Find and call the appropriate loading function for the current page
                    if (typeof loadIssues === 'function' && document.getElementById('issues-list')) {
                        loadIssues();
                    } else if (typeof loadDashboardData === 'function') {
                        loadDashboardData();
                    } else if (typeof window.loadStudentIssues === 'function' && document.getElementById('my-issues-list')) {
                        window.loadStudentIssues();
                    } else {
                        const currentDashboard = document.querySelector('body').className;
                        if (currentDashboard.includes('role-faculty')) {
                            if (window.loadFacultyIssues) window.loadFacultyIssues();
                        } else if (currentDashboard.includes('role-hod')) {
                            if (window.loadHodIssues) window.loadHodIssues();
                        } else if (currentDashboard.includes('role-admin')) {
                            if (window.loadAdminIssues) window.loadAdminIssues();
                        } else if (currentDashboard.includes('role-student')) {
                            // Try to call loadIssues if it exists on the page (like my-issues.html)
                            if (window.loadStudentIssues) window.loadStudentIssues();
                            else window.location.reload();
                        }
                    }
                } else {
                    const data = await res.json();
                    showNotification(data.msg || 'Deletion failed', 'error');
                }
            } catch (err) {
                console.error(err);
                showNotification('Server error', 'error');
            }
        }
    );
};

// --- MODAL UTILS ---
const showConfirmModal = (title, message, onConfirm) => {
    let overlay = document.querySelector('.confirm-modal-overlay');
    
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'confirm-modal-overlay';
        overlay.innerHTML = `
            <div class="confirm-card">
                <div class="confirm-icon">
                    <i class="fas fa-trash-alt"></i>
                </div>
                <h3 class="confirm-title"></h3>
                <p class="confirm-text"></p>
                <div class="confirm-actions">
                    <button class="btn btn-cancel" id="modal-cancel">Cancel</button>
                    <button class="btn btn-confirm" id="modal-confirm">Delete</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
    }

    const titleEl = overlay.querySelector('.confirm-title');
    const textEl = overlay.querySelector('.confirm-text');
    const confirmBtn = overlay.querySelector('#modal-confirm');
    const cancelBtn = overlay.querySelector('#modal-cancel');

    titleEl.textContent = title;
    textEl.textContent = message;

    const closeModal = () => {
        overlay.classList.remove('active');
        // Remove listeners to avoid memory leaks/multiple triggers
        confirmBtn.onclick = null;
        cancelBtn.onclick = null;
    };

    confirmBtn.onclick = () => {
        onConfirm();
        closeModal();
    };

    cancelBtn.onclick = closeModal;
    overlay.onclick = (e) => {
        if (e.target === overlay) closeModal();
    };

    // Show modal
    setTimeout(() => overlay.classList.add('active'), 10);
};
