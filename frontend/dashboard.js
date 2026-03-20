
const API_URL = '/api';

const user = JSON.parse(localStorage.getItem('user'));
const token = localStorage.getItem('token');

// Auth protection
if (!token && !window.location.pathname.endsWith('index.html') && !window.location.pathname.endsWith('signup.html')) {
    window.location.href = 'index.html';
}

// Sidebar & Role-based UI
if (user) {
    if (document.getElementById('welcome-msg')) {
        document.getElementById('welcome-msg').innerText = `Welcome back, ${user.name}!`;
    }
    if (document.getElementById('role-title')) {
        document.getElementById('role-title').innerText = `${user.role} Dashboard`;
    }
    if (user.role === 'Student' && document.getElementById('sidebar-submit-link')) {
        document.getElementById('sidebar-submit-link').style.display = 'flex';
    }
}

// Load issues & Stats
const loadIssues = async () => {
    const list = document.getElementById('issues-list');
    if (!list) return;

    try {
        const res = await fetch(`${API_URL}/issues`, {
            headers: { 'x-auth-token': token }
        });
        const issues = await res.json();
        list.innerHTML = '';

        if (!Array.isArray(issues) || issues.length === 0) {
            list.innerHTML = '<div style="text-align: center; padding: 3rem; color: var(--text-muted);"><i class="fas fa-inbox" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i><p>No issues found yet.</p></div>';
            updateStats(0, 0, 0);
            return;
        }

        let total = issues.length;
        let pending = issues.filter(i => i.status === 'Pending').length;
        let resolved = issues.filter(i => i.status === 'Resolved').length;
        updateStats(total, pending, resolved);

        issues.forEach(issue => {
            const card = document.createElement('div');
            card.className = 'issue-card fade-in';
            const statusClass = issue.status.replace(' ', '-').toLowerCase();
            const hasUpvoted = issue.upvotedBy && issue.upvotedBy.includes(user.id);
            
            card.innerHTML = `
                <div class="issue-header">
                    <div>
                        <h4 style="font-size: 1.1rem; font-weight: 600; margin-bottom: 0.25rem;">${issue.title}</h4>
                        <span style="color: var(--text-muted); font-size: 0.85rem;"><i class="fas fa-tag"></i> ${issue.category}</span>
                    </div>
                    <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 0.5rem;">
                        <span class="issue-badge badge-${statusClass}">${issue.status}</span>
                        <div class="upvote-container" style="display: flex; align-items: center; gap: 0.5rem; font-weight: 600; color: ${hasUpvoted ? 'var(--primary-color)' : 'var(--text-muted)'}; cursor: pointer;" onclick="upvoteIssue('${issue._id}')">
                            <i class="${hasUpvoted ? 'fas' : 'far'} fa-thumbs-up"></i>
                            <span>${issue.votes || 0}</span>
                        </div>
                    </div>
                </div>
                <p style="color: var(--text-muted); font-size: 0.95rem; margin-bottom: 1.25rem;">${issue.description}</p>
                <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 1rem;">
                    <div style="font-size: 0.85rem; color: var(--text-muted);">
                        <i class="fas fa-user-circle"></i> ${issue.createdBy ? issue.createdBy.name : 'Unknown'}
                        <span style="margin: 0 0.5rem;">•</span>
                        <i class="fas fa-calendar-alt"></i> ${new Date(issue.createdAt).toLocaleDateString()}
                    </div>
                    <div class="actions">
                        ${user.role !== 'Student' && issue.status !== 'Resolved' ? `
                            <button class="btn btn-primary" onclick="resolveIssue('${issue._id}')" style="width: auto; font-size: 0.8rem; background: var(--status-resolved); border: none;">Resolve</button>
                            <button class="btn btn-primary" onclick="escalateIssue('${issue._id}')" style="width: auto; font-size: 0.8rem; background: var(--status-in-progress); border: none;">Escalate</button>
                        ` : ''}
                    </div>
                </div>
            `;
            list.appendChild(card);
        });
    } catch (err) {
        console.error(err);
    }
};

const updateStats = (total, pending, resolved) => {
    if (document.getElementById('stat-total')) document.getElementById('stat-total').innerText = total;
    if (document.getElementById('stat-pending')) document.getElementById('stat-pending').innerText = pending;
    if (document.getElementById('stat-resolved')) document.getElementById('stat-resolved').innerText = resolved;
};

if (document.getElementById('issues-list')) {
    loadIssues();
}

// Submit issue
if (document.getElementById('issue-form')) {
    document.getElementById('issue-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.innerText = 'Submitting...';

        const title = document.getElementById('issue-title').value;
        const category = document.getElementById('issue-category').value;
        const description = document.getElementById('issue-desc').value;

        try {
            const res = await fetch(`${API_URL}/issues`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-auth-token': token
                },
                body: JSON.stringify({ title, description, category })
            });
            if (res.ok) {
                alert('Issue submitted successfully!');
                window.location.href = 'dashboard.html';
            } else {
                alert('Failed to submit issue');
                btn.disabled = false;
                btn.innerText = 'Submit Issue';
            }
        } catch (err) {
            console.error(err);
            btn.disabled = false;
            btn.innerText = 'Submit Issue';
        }
    });
}

// Global functions for buttons
window.resolveIssue = async (id) => {
    if (!confirm('Mark this issue as resolved?')) return;
    try {
        const res = await fetch(`${API_URL}/issues/resolve/${id}`, {
            method: 'PUT',
            headers: { 'x-auth-token': token }
        });
        if (res.ok) loadIssues();
    } catch (err) {
        console.error(err);
    }
};

window.escalateIssue = async (id) => {
    if (!confirm('Escalate this issue to the next level?')) return;
    try {
        const res = await fetch(`${API_URL}/issues/escalate/${id}`, {
            method: 'PUT',
            headers: { 'x-auth-token': token }
        });
        if (res.ok) {
            alert('Issue escalated successfully!');
            loadIssues();
        } else {
            const data = await res.json();
            alert(data.msg || 'Escalation failed');
        }
    } catch (err) {
        console.error(err);
    }
};

window.upvoteIssue = async (id) => {
    try {
        const res = await fetch(`${API_URL}/issues/upvote/${id}`, {
            method: 'PUT',
            headers: { 'x-auth-token': token }
        });
        if (res.ok) {
            loadIssues();
        } else {
            const data = await res.json();
            if (data.msg) alert(data.msg);
        }
    } catch (err) {
        console.error(err);
    }
};

// Logout
if (document.getElementById('logout-btn')) {
    document.getElementById('logout-btn').addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.clear();
        window.location.href = 'index.html';
    });
}

// Dark Mode Toggle
const darkModeToggle = document.getElementById('dark-mode-toggle');
const body = document.body;

const enableDarkMode = () => {
    body.classList.add('dark-mode');
    localStorage.setItem('darkMode', 'enabled');
};

const disableDarkMode = () => {
    body.classList.remove('dark-mode');
    localStorage.setItem('darkMode', 'disabled');
};

if (localStorage.getItem('darkMode') === 'enabled') {
    enableDarkMode();
}

darkModeToggle.addEventListener('click', () => {
    if (localStorage.getItem('darkMode') !== 'enabled') {
        enableDarkMode();
    } else {
        disableDarkMode();
    }
});
